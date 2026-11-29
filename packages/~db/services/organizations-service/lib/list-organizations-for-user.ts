import { ROUTES, TABLES } from '~core/constants';
import { WEB_ORIGIN } from '~core/origin';
import { db } from '../../..';

const DEFAULT_LIMIT = 50;

export const listOrganizationsForUser = async (input: {
	userId: string;
	limit?: number;
	offset?: number;
}) => {
	const limit = input.limit ?? DEFAULT_LIMIT;
	const offset = input.offset ?? 0;

	const rows = await db
		.selectFrom(TABLES.Organization)
		.select(['id', 'name'])
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'organization.id')
					.where('userId', '=', input.userId),
			),
		)
		.orderBy('name', 'asc')
		.orderBy('id', 'asc')
		.limit(limit + 1)
		.offset(offset)
		.execute();

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	return {
		organizations: page.map((row) => ({
			id: row.id,
			name: row.name,
			url: `${WEB_ORIGIN}${ROUTES.web.dashboard.org(row.id)}`,
		})),
		nextOffset: hasMore ? offset + page.length : null,
	};
};
