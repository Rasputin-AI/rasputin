import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { InvestigationTrigger } from '../../../schemas';

export type ResolveInvestigationLaunchResult =
	| {
			action: 'ready';
			organizationId: string;
			projectId: string;
			errorGroupId: string;
			triggerReason: InvestigationTrigger;
			deployId: string;
	  }
	| { action: 'skipped'; reason: 'not_found' | 'not_valid' | 'missing_deploy' };

export const resolveInvestigationLaunch = async (
	errorGroupId: string,
): Promise<ResolveInvestigationLaunchResult> => {
	const group = await db
		.selectFrom(TABLES.ErrorGroup)
		.select([
			'id',
			'organization_id',
			'project_id',
			'classification',
			'first_deploy_id',
			'regressed_at',
			'regressed_in_deploy_id',
		])
		.where('id', '=', errorGroupId)
		.executeTakeFirst();

	if (!group) return { action: 'skipped', reason: 'not_found' };
	if (group.classification !== 'valid') return { action: 'skipped', reason: 'not_valid' };

	let triggerReason: InvestigationTrigger = 'new_fingerprint';
	let deployId: string | null = group.first_deploy_id;

	if (group.regressed_at && group.regressed_in_deploy_id) {
		const investigationSinceRegression = await db
			.selectFrom(TABLES.Investigation)
			.select('id')
			.where('error_group_id', '=', group.id)
			.where('created_at', '>=', group.regressed_at)
			.executeTakeFirst();

		if (!investigationSinceRegression) {
			triggerReason = 'regression';
			deployId = group.regressed_in_deploy_id;
		}
	}

	if (!deployId) return { action: 'skipped', reason: 'missing_deploy' };

	return {
		action: 'ready',
		organizationId: group.organization_id,
		projectId: group.project_id,
		errorGroupId: group.id,
		triggerReason,
		deployId,
	};
};
