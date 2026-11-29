import { TABLES } from '~core/constants';
import {
	isGroupResolutionTransitionSuccess,
	transitionGroupResolution,
} from '~core/lib/resolution';
import { logger } from '~core/logger';
import { db } from '../../..';
import { ErrorGroupEvents } from '../../error-group-events-service';

export type ManualResolveErrorGroupResult =
	| { status: 'resolved' }
	| { status: 'already_resolved' }
	| { status: 'not_found' }
	| { status: 'investigating' };

export const manualResolveErrorGroup = async (
	errorGroupId: string,
	contextId: string,
	now = new Date(),
): Promise<ManualResolveErrorGroupResult> => {
	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.select(['id', 'organization_id', 'resolution_state', 'occurrence_count', 'classification'])
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!group) return { status: 'not_found' };
	if (group.classification === 'noise') return { status: 'not_found' };

	const activeInvestigation = await db
		.selectFrom(TABLES.Investigation)
		.select('id')
		.where('error_group_id', '=', errorGroupId)
		.where('status', 'in', ['pending', 'running'])
		.executeTakeFirst();

	if (activeInvestigation) return { status: 'investigating' };

	const transition = transitionGroupResolution(
		group.resolution_state,
		{ type: 'manual_resolve' },
		now,
	);

	if (!isGroupResolutionTransitionSuccess(transition)) {
		return { status: 'already_resolved' };
	}

	await db.transaction().execute(async (trx) => {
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
				via: 'manual',
				deploy_id: null,
				occurrence_count: Number(group.occurrence_count),
			},
		});
	});

	logger.info('Manually resolved error group', contextId, { errorGroupId: group.id });

	return { status: 'resolved' };
};
