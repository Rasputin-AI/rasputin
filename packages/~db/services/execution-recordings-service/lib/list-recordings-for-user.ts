import { parseRuntimeExecutionKind } from '~core/lib';
import { db } from '../../..';
import { ExecutionTypes } from '../../execution-types-service/execution-types-service';
import { Projects } from '../../projects-service/projects-service';
import { listRecordingSummariesForType } from './list-recording-summaries-for-type';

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

export const listRecordingsForUser = async (input: {
	userId: string;
	projectId: string;
	executionTypeId: string;
	limit?: number;
	cursor?: string;
}) => {
	const empty = { recordings: [], nextCursor: null };

	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});
	if (!project) return empty;

	const after = input.cursor ? decodeCursor(input.cursor) : null;
	if (input.cursor && !after) return empty;

	const typeRow = await ExecutionTypes.find({
		projectId: project.id,
		organizationId: project.organizationId,
		executionTypeId: input.executionTypeId,
	});
	if (!typeRow) return empty;

	const limit = input.limit ?? DEFAULT_LIMIT;
	const rows = await listRecordingSummariesForType(db, {
		projectId: project.id,
		organizationId: project.organizationId,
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
