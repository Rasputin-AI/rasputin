import { TABLES } from '~core/constants';
import {
	isGroupResolutionTransitionSuccess,
	transitionGroupResolution,
} from '~core/lib/resolution';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { DeployResolvedVia } from '../../../schemas/schema-primitives';
import { ErrorGroupEvents } from '../../error-group-events-service';

export type ResolveErrorGroupFromDeployResult =
	| { status: 'resolved' }
	| { status: 'already_resolved' }
	| { status: 'already_recorded' }
	| { status: 'still_occurring' }
	| { status: 'not_found' };

export const resolveErrorGroupFromDeploy = async (
	errorGroupId: string,
	deployId: string,
	via: DeployResolvedVia,
	contextId: string,
	resolvedAt: Date,
	investigationId: string | null = null,
): Promise<ResolveErrorGroupFromDeployResult> => {
	const result = await db
		.transaction()
		.execute(async (trx): Promise<ResolveErrorGroupFromDeployResult> => {
			// Ingestion takes the same row lock before updating counters and reopening.
			const group = await trx
				.selectFrom(TABLES.ErrorGroup)
				.select([
					'id',
					'organization_id',
					'resolution_state',
					'resolved_via',
					'occurrence_count',
					'classification',
					'latest_seen_deploy_at',
				])
				.where('id', '=', errorGroupId)
				.forUpdate()
				.executeTakeFirst();

			if (!group || group.classification === 'noise') return { status: 'not_found' };

			const stillOccurring =
				group.latest_seen_deploy_at !== null && group.latest_seen_deploy_at >= resolvedAt;
			if (investigationId) {
				// History consumes this fix attempt, even if it failed. Retrying an old
				// marker must never resolve a later regression or a failed fix.
				const recorded = await trx
					.selectFrom(TABLES.ErrorGroupEvent)
					.select('id')
					.where('error_group_id', '=', group.id)
					.where('investigation_id', '=', investigationId)
					.where('type', '=', 'fix_deployed')
					.executeTakeFirst();

				if (recorded) return { status: 'already_recorded' };

				await ErrorGroupEvents.record(trx, {
					type: 'fix_deployed',
					organizationId: group.organization_id,
					errorGroupId: group.id,
					investigationId,
					payload: { via, deploy_id: deployId, still_occurring: stillOccurring },
				});
			}

			const transition = transitionGroupResolution(
				group.resolution_state,
				{ type: 'fix_deployed', investigationId, deployId, via },
				resolvedAt,
				{ resolvedVia: group.resolved_via },
			);

			if (!isGroupResolutionTransitionSuccess(transition)) {
				return { status: 'already_resolved' };
			}

			const clearedPending = {
				pending_resolution_type: null,
				pending_resolution_commit_sha: null,
				pending_resolution_requested_at: null,
			};

			if (stillOccurring) {
				// A marker attempt is consumed by history, without canceling an
				// independent pending request. A failed pending request is cleared
				// so "next deploy" cannot resolve the issue in a later release.
				if (!investigationId) {
					await trx
						.updateTable(TABLES.ErrorGroup)
						.set({ ...clearedPending, updated_at: new Date() })
						.where('id', '=', group.id)
						.execute();
				}

				return { status: 'still_occurring' };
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
					...clearedPending,
					updated_at: resolvedAt,
				})
				.where('id', '=', group.id)
				.execute();

			await ErrorGroupEvents.record(trx, {
				type: 'resolved',
				organizationId: group.organization_id,
				errorGroupId: group.id,
				investigationId,
				payload: {
					via,
					deploy_id: deployId,
					occurrence_count: Number(group.occurrence_count),
				},
			});
			return { status: 'resolved' };
		});

	logger.info('Evaluated error group deploy resolution', contextId, {
		errorGroupId,
		investigationId,
		deployId,
		via,
		status: result.status,
	});

	return result;
};
