import { ROUTES, TABLES } from '~core/constants';
import { WEB_ORIGIN } from '~core/origin';
// Import client directly so tests can mock this module without loading the real pool.
import { db } from '../../../client';

const DEFAULT_LIMIT = 50;

export const listProjectsForUser = async (input: {
	userId: string;
	organizationId?: string;
	limit?: number;
	offset?: number;
}) => {
	const limit = input.limit ?? DEFAULT_LIMIT;
	const offset = input.offset ?? 0;
	const organizationId = input.organizationId;

	let query = db
		.selectFrom(TABLES.Project)
		.innerJoin(TABLES.Organization, 'organization.id', 'project.organization_id')
		.select([
			'project.id',
			'project.name',
			'project.organization_id as organizationId',
			'organization.name as organizationName',
		])
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'project.organization_id')
					.where('userId', '=', input.userId),
			),
		);

	if (organizationId !== undefined) {
		query = query.where('project.organization_id', '=', organizationId);
	}

	const rows = await query
		.orderBy('organization.name', 'asc')
		.orderBy('project.name', 'asc')
		.orderBy('project.id', 'asc')
		.limit(limit + 1)
		.offset(offset)
		.execute();

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	return {
		projects: page.map((row) => ({
			id: row.id,
			name: row.name,
			organizationId: row.organizationId,
			organizationName: row.organizationName,
			url: `${WEB_ORIGIN}${ROUTES.web.dashboard.project(row.id)}`,
		})),
		nextOffset: hasMore ? offset + page.length : null,
	};
};
