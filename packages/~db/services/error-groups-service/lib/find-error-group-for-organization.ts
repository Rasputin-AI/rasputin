import { TABLES } from '~core/constants';
import { db } from '../../..';
import type {
	ErrorGroupClassification,
	PendingResolutionType,
	ResolutionState,
} from '../../../schemas';
import type { ResolvedVia } from '../../../schemas/schema-primitives';
import type { Json } from '../../../types';

type ErrorGroupForOrganization = {
	id: string;
	project_id: string;
	project_name: string;
	headline: string | null;
	message: string;
	error_type: string;
	culprit: string | null;
	classification: ErrorGroupClassification | null;
	resolution_state: ResolutionState;
	resolved_via: ResolvedVia | null;
	pending_resolution_type: PendingResolutionType | null;
	pending_resolution_commit_sha: string | null;
	pending_resolution_requested_at: Date | null;
	regressed_at: Date | null;
	occurrence_count: number;
	first_seen_at: Date;
	last_seen_at: Date;
	daily_counts: Json;
	environment_stats: Json;
};

export const findErrorGroupForOrganization = async (
	errorGroupId: string,
	organizationId: string,
): Promise<ErrorGroupForOrganization | undefined> => {
	const row = await db
		.selectFrom(TABLES.ErrorGroup)
		.innerJoin(TABLES.Project, 'project.id', 'error_groups.project_id')
		.select([
			'error_groups.id',
			'error_groups.project_id',
			'project.name as project_name',
			'error_groups.headline',
			'error_groups.message',
			'error_groups.error_type',
			'error_groups.culprit',
			'error_groups.classification',
			'error_groups.resolution_state',
			'error_groups.resolved_via',
			'error_groups.pending_resolution_type',
			'error_groups.pending_resolution_commit_sha',
			'error_groups.pending_resolution_requested_at',
			'error_groups.regressed_at',
			'error_groups.occurrence_count',
			'error_groups.first_seen_at',
			'error_groups.last_seen_at',
			'error_groups.daily_counts',
			'error_groups.environment_stats',
		])
		.where('error_groups.id', '=', errorGroupId)
		.where('error_groups.organization_id', '=', organizationId)
		.executeTakeFirst();

	if (!row) return undefined;

	return {
		...row,
		occurrence_count: Number(row.occurrence_count),
	};
};
