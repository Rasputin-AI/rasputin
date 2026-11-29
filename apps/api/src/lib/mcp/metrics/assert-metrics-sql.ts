import { parse } from 'libpg-query';
import {
	MCP_METRICS_QUERY_FUNCTIONS,
	MCP_METRICS_QUERY_MAX_SQL_CHARS,
	MCP_METRICS_RELATIONS,
} from '~core/constants';
import { isRecord } from '~utils/is-record';

type Inspected = {
	writes: boolean;
	into: boolean;
	locking: boolean;
	xml: boolean;
	tables: { schema: string | null; name: string }[];
	ctes: Set<string>;
	funcs: { schema: string | null; name: string }[];
	badFunc: boolean;
};

type Failed = { ok: false; error: string };

const ALLOWED_RELATIONS = new Set<string>(MCP_METRICS_RELATIONS);
const ALLOWED_FUNCTIONS = new Set<string>(MCP_METRICS_QUERY_FUNCTIONS);
const ALLOWED_FUNCTION_SCHEMAS = new Set(['mcp', 'pg_catalog']);

const WRITE_STATEMENTS = new Set([
	'CopyStmt',
	'CreateTableAsStmt',
	'DeleteStmt',
	'InsertStmt',
	'MergeStmt',
	'UpdateStmt',
]);

const fail = (error: string): Failed => ({ ok: false, error });

const ident = (node: unknown) => {
	if (!isRecord(node)) return null;
	if (typeof node.sval === 'string') return node.sval.toLowerCase();
	if (isRecord(node.String) && typeof node.String.sval === 'string') {
		return node.String.sval.toLowerCase();
	}
	return null;
};

const inspect = (node: unknown, out: Inspected) => {
	if (Array.isArray(node)) {
		for (const child of node) inspect(child, out);
		return;
	}
	if (!isRecord(node)) return;

	if (isRecord(node.RangeVar) && typeof node.RangeVar.relname === 'string') {
		out.tables.push({
			schema:
				typeof node.RangeVar.schemaname === 'string'
					? node.RangeVar.schemaname.toLowerCase()
					: null,
			name: node.RangeVar.relname.toLowerCase(),
		});
	}

	if (isRecord(node.CommonTableExpr) && typeof node.CommonTableExpr.ctename === 'string') {
		out.ctes.add(node.CommonTableExpr.ctename.toLowerCase());
	}

	if (isRecord(node.FuncCall) && Array.isArray(node.FuncCall.funcname)) {
		const parts = node.FuncCall.funcname.map(ident).filter((part): part is string => part !== null);
		const name = parts.at(-1);
		if (parts.length > 2) {
			out.badFunc = true;
		} else if (name && parts.length === 1) {
			out.funcs.push({ schema: null, name });
		} else if (name && parts.length === 2) {
			const schema = parts[0];
			if (schema) out.funcs.push({ schema, name });
		}
	}

	if (node.intoClause) out.into = true;
	if (node.lockingClause) out.locking = true;

	for (const [key, child] of Object.entries(node)) {
		if (WRITE_STATEMENTS.has(key)) out.writes = true;
		if (key === 'XmlExpr' || key === 'RangeTableFunc') out.xml = true;
		inspect(child, out);
	}
};

export const assertMcpMetricsSql = async (
	sql: string,
): Promise<{ ok: true; sql: string } | Failed> => {
	const trimmed = sql.trim().replace(/;+\s*$/, '');
	if (trimmed.length === 0) return fail('SQL is empty.');
	if (trimmed.length > MCP_METRICS_QUERY_MAX_SQL_CHARS) {
		return fail(`SQL must be at most ${MCP_METRICS_QUERY_MAX_SQL_CHARS} characters.`);
	}

	let parsed: unknown;
	try {
		parsed = await parse(trimmed);
	} catch (error) {
		return fail(error instanceof Error ? error.message : 'SQL could not be parsed.');
	}

	if (!isRecord(parsed) || !Array.isArray(parsed.stmts) || parsed.stmts.length !== 1) {
		return fail('Only one SQL statement is allowed.');
	}

	const stmt = isRecord(parsed.stmts[0]) ? parsed.stmts[0].stmt : null;
	if (!isRecord(stmt) || !('SelectStmt' in stmt)) {
		return fail('Only SELECT or WITH … SELECT is allowed.');
	}

	const found: Inspected = {
		writes: false,
		into: false,
		locking: false,
		xml: false,
		tables: [],
		ctes: new Set(),
		funcs: [],
		badFunc: false,
	};

	inspect(stmt, found);

	if (found.writes || found.into || found.locking || found.xml || found.badFunc) {
		return fail('SQL can only read mcp metrics views.');
	}

	for (const table of found.tables) {
		if (!table.schema && found.ctes.has(table.name)) continue;
		const schema = table.schema ?? 'mcp';
		if (schema !== 'mcp' || !ALLOWED_RELATIONS.has(table.name)) {
			const relation = table.schema ? `${table.schema}.${table.name}` : table.name;
			return fail(`Relation ${relation} is not allowed. Use get_metrics_schema.`);
		}
	}

	for (const fn of found.funcs) {
		if (fn.schema && !ALLOWED_FUNCTION_SCHEMAS.has(fn.schema)) {
			return fail(`Function ${fn.schema}.${fn.name} is not allowed.`);
		}

		if (!ALLOWED_FUNCTIONS.has(fn.name)) {
			return fail(`Function ${fn.name} is not allowed.`);
		}
	}

	return { ok: true, sql: trimmed };
};
