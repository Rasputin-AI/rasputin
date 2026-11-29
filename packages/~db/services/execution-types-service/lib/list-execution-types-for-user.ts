import { sql } from 'kysely';
import { ROUTES, TABLES } from '~core/constants';
import { parseRuntimeExecutionKind } from '~core/lib';
import { WEB_ORIGIN } from '~core/origin';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';
import { Projects } from '../../projects-service/projects-service';

const DEFAULT_LIMIT = 50;

export const listExecutionTypesForUser = async (input: {
	userId: string;
	projectId: string;
	environment: Environment;
	q?: string;
	limit?: number;
	offset?: number;
}) => {
	const project = await Projects.findAccessibleForUser({
		userId: input.userId,
		projectId: input.projectId,
	});
	if (!project) return { executionTypes: [], nextOffset: null };

	const limit = input.limit ?? DEFAULT_LIMIT;
	const offset = input.offset ?? 0;
	const search = input.q?.trim();

	let query = db
		.selectFrom(TABLES.ExecutionType)
		.select([
			'id',
			'execution_key',
			'environment',
			'kind',
			'http_method',
			'route',
			'name',
			'last_seen_at',
		])
		.where('project_id', '=', project.id)
		.where('organization_id', '=', project.organizationId)
		.where('environment', '=', input.environment);

	if (search) {
		const pattern = `%${search.replaceAll(/[\\%_]/g, '\\$&')}%`;
		query = query.where('execution_key', 'ilike', pattern);
	}

	const rows = await query
		.orderBy(sql`last_seen_at DESC NULLS LAST`)
		.orderBy('execution_key', 'desc')
		.limit(limit + 1)
		.offset(offset)
		.execute();

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	return {
		executionTypes: page.map((row) => ({
			id: row.id,
			executionKey: row.execution_key,
			environment: row.environment,
			kind: parseRuntimeExecutionKind(row.kind),
			httpMethod: row.http_method,
			route: row.route,
			name: row.name,
			lastSeenAt: row.last_seen_at?.toISOString() ?? null,
			url: `${WEB_ORIGIN}${ROUTES.web.dashboard.projectExecutionType(project.id, row.id)}`,
		})),
		nextOffset: hasMore ? offset + page.length : null,
	};
};
