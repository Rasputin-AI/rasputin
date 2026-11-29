import { TABLES } from '~core/constants';
import {
	isGroupResolutionTransitionSuccess,
	transitionGroupResolution,
} from '~core/lib/resolution';
import { logger } from '~core/logger';
import { db } from '../../..';
import { ErrorGroupEvents } from '../../error-group-events-service';

export type ResolveSilentErrorGroupResult =
	| { status: 'resolved' }
	| { status: 'already_resolved' }
	| { status: 'not_found' }
	| { status: 'not_silent' }
	| { status: 'investigating' };

export const resolveSilentErrorGroup = async (
	errorGroupId: string,
	contextId: string,
	cutoff: Date,
	now = new Date(),
): Promise<ResolveSilentErrorGroupResult> => {
	const result = await db
		.transaction()
		.execute(async (trx): Promise<ResolveSilentErrorGroupResult> => {
			// Recheck inactivity under the same row lock ingestion uses. An occurrence
			// received after the sweep selected this group must prevent resolution.
			const group = await trx
				.selectFrom(TABLES.ErrorGroup)
				.select([
					'id',
					'organization_id',
					'resolution_state',
					'occurrence_count',
					'classification',
					'last_seen_at',
				])
				.where('id', '=', errorGroupId)
				.forUpdate()
				.executeTakeFirst();

			if (!group || group.classification === 'noise') return { status: 'not_found' };
			if (group.last_seen_at >= cutoff) return { status: 'not_silent' };

			const activeInvestigation = await trx
				.selectFrom(TABLES.Investigation)
				.select('id')
				.where('error_group_id', '=', errorGroupId)
				.where('status', 'in', ['pending', 'running'])
				.executeTakeFirst();

			if (activeInvestigation) return { status: 'investigating' };

			const transition = transitionGroupResolution(
				group.resolution_state,
				{ type: 'silence' },
				now,
			);

			if (!isGroupResolutionTransitionSuccess(transition)) {
				return { status: 'already_resolved' };
			}

			await trx
				.updateTable(TABLES.ErrorGroup)
				.set({
					resolution_state: transition.fields.resolutionState,
					resolved_by_investigation_id: transition.fields.resolvedByInvestigationId,
					resolved_in_deploy_id: transition.fields.resolvedInDeployId,
					resolved_via: transition.fields.resolvedVia,
					resolved_at: transition.fields.resolvedAt,
					regression_armed_at: transition.fields.regressionArmedAt,
					regressed_at: transition.fields.regressedAt,
					regressed_in_deploy_id: transition.fields.regressedInDeployId,
					pending_resolution_type: null,
					pending_resolution_commit_sha: null,
					pending_resolution_requested_at: null,
					updated_at: now,
				})
				.where('id', '=', group.id)
				.execute();

			await ErrorGroupEvents.record(trx, {
				type: 'resolved',
				organizationId: group.organization_id,
				errorGroupId: group.id,
				investigationId: null,
				payload: {
					via: 'silence',
					deploy_id: null,
					occurrence_count: Number(group.occurrence_count),
				},
			});

			return { status: 'resolved' };
		});

	if (result.status === 'resolved') {
		logger.info('Resolved silent error group', contextId, { errorGroupId });
	}

	return result;
};
