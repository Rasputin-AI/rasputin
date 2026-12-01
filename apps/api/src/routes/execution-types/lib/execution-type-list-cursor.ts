import { FUNCTION_LIST_SORTS } from '~core/constants/function-explorer';
import type { FunctionListSort } from '~core/data-types';
import { type Environment, environmentSchema } from '~db/schemas/schema-primitives';
import { encodeJsonBase64Url } from '~utils/binary';

export type ExecutionTypeListCursor = {
	sort: FunctionListSort;
	sortValue: string | null;
	lastSeenAt: Date | null;
	executionKey: string;
	environment: Environment;
};

const sortValuePattern = /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i;

const isSort = (value: unknown): value is FunctionListSort => {
   	return typeof value === 'string' && (FUNCTION_LIST_SORTS as readonly string[]).includes(value);
}

export const encodeExecutionTypeListCursor = (cursor: ExecutionTypeListCursor): string =>
	encodeJsonBase64Url({
		s: cursor.sort,
		v: cursor.sortValue,
		t: cursor.lastSeenAt?.toISOString() ?? null,
		k: cursor.executionKey,
		e: cursor.environment,
	});

export const decodeExecutionTypeListCursor = (cursor: string): ExecutionTypeListCursor | null => {
	try {
		const parsed: unknown = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
		if (
			typeof parsed !== 'object' ||
			parsed === null ||
			!('s' in parsed) ||
			!('v' in parsed) ||
			!('t' in parsed) ||
			!('k' in parsed) ||
			!('e' in parsed) ||
			!isSort(parsed.s) ||
			(parsed.v !== null && typeof parsed.v !== 'string') ||
			(parsed.t !== null && typeof parsed.t !== 'string') ||
			typeof parsed.k !== 'string'
		) {
			return null;
        }

		if (parsed.v !== null && (parsed.v.length > 100 || !sortValuePattern.test(parsed.v))) {
			return null;
		}

		const environment = environmentSchema.safeParse(parsed.e);
		if (parsed.k.length === 0 || !environment.success) return null;

		let lastSeenAt: Date | null = null;
		if (typeof parsed.t === 'string') {
			lastSeenAt = new Date(parsed.t);
			if (Number.isNaN(lastSeenAt.getTime())) return null;
		}

		return {
			sort: parsed.s,
			sortValue: parsed.v,
			lastSeenAt,
			executionKey: parsed.k,
			environment: environment.data,
		};
	} catch {
		return null;
	}
};
