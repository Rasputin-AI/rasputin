import { parseRuntimeExecutionKind } from '~core/lib';
import { db } from '~db';
import { ExecutionRecordings, ExecutionTypes } from '~db/services';

const DEFAULT_LIMIT = 50;

const encodeCursor = (cursor: { createdAt: Date; id: string }) =>
	Buffer.from(`${cursor.createdAt.toISOString()}\t${cursor.id}`).toString('base64url');

const decodeCursor = (cursor: string) => {
	const decoded = Buffer.from(cursor, 'base64url').toString('utf8');
	const separator = decoded.indexOf('\t');
	if (separator <= 0 || separator === decoded.length - 1) return null;

	const createdAt = new Date(decoded.slice(0, separator));
	const id = decoded.slice(separator + 1);
	if (Number.isNaN(createdAt.getTime()) || id.length === 0) return null;

	return { createdAt, id };
};

export const listRecordings = async (input: {
	organizationId: string;
	projectId: string;
	executionTypeId: string;
	limit?: number;
	cursor?: string;
}) => {
	const empty = { recordings: [], nextCursor: null };

	const after = input.cursor ? decodeCursor(input.cursor) : null;
	if (input.cursor && !after) return empty;

	const typeRow = await ExecutionTypes.find({
		projectId: input.projectId,
		organizationId: input.organizationId,
		executionTypeId: input.executionTypeId,
	});
	if (!typeRow) return empty;

	const limit = input.limit ?? DEFAULT_LIMIT;
	const rows = await ExecutionRecordings.listSummariesForType(db, {
		projectId: input.projectId,
		organizationId: input.organizationId,
		environment: typeRow.environment,
		executionKey: typeRow.execution_key,
		limit: limit + 1,
		cursor: after,
	});

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;
	const last = page.at(-1);

	return {
		recordings: page.map((row) => ({
			id: row.id,
			outcome: row.outcome === 'error' ? 'error' : 'success',
			kind: parseRuntimeExecutionKind(row.kind),
			requestMethod: row.request_method,
			requestStatus: row.request_status,
			durationMs: row.duration_ms,
			createdAt: row.created_at.toISOString(),
		})),
		nextCursor: hasMore && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null,
	};
};
