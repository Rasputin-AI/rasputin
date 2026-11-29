import { TABLES } from '~core/constants';
import { buildErrorGroupUrl } from '~core/lib';
import { db } from '../../..';
import type { Environment } from '../../../schemas/schema-primitives';

const DEFAULT_LIMIT = 50;

export const listErrorGroupsForUser = async (input: {
	userId: string;
	projectId: string;
	environment: Environment;
	limit?: number;
	offset?: number;
}) => {
	const limit = input.limit ?? DEFAULT_LIMIT;
	const offset = input.offset ?? 0;

	const rows = await db
		.selectFrom(TABLES.ErrorGroup)
		.innerJoin(TABLES.Project, 'project.id', 'error_groups.project_id')
		.select([
			'error_groups.id',
			'error_groups.project_id as projectId',
			'project.name as projectName',
			'error_groups.organization_id as organizationId',
			'error_groups.headline',
			'error_groups.message',
			'error_groups.error_type as errorType',
			'error_groups.classification',
			'error_groups.resolution_state as resolutionState',
			'error_groups.created_at as createdAt',
		])
		.where('error_groups.project_id', '=', input.projectId)
		.where('error_groups.resolution_state', '=', 'open')
		.where('error_groups.classification', '=', 'valid')
		.where('error_groups.triaged_at', 'is not', null)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'error_groups.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.where((eb) =>
			eb.exists(
				eb
					.selectFrom(TABLES.Occurrence)
					.select('id')
					.whereRef('occurrences.error_group_id', '=', 'error_groups.id')
					.where('occurrences.environment', '=', input.environment),
			),
		)
		.orderBy('error_groups.created_at', 'desc')
		.orderBy('error_groups.id', 'desc')
		.limit(limit + 1)
		.offset(offset)
		.execute();

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	return {
		errorGroups: page.map((row) => ({
			id: row.id,
			projectId: row.projectId,
			projectName: row.projectName,
			organizationId: row.organizationId,
			headline: row.headline,
			message: row.message,
			errorType: row.errorType,
			classification: row.classification,
			resolutionState: row.resolutionState,
			createdAt: row.createdAt.toISOString(),
			url: buildErrorGroupUrl(row.projectId, row.id),
		})),
		nextOffset: hasMore ? offset + page.length : null,
	};
};
