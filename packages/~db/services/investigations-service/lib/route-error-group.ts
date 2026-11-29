import { db } from '../../..';
import { isUniqueViolation } from '../../../helpers';
import type { InvestigationTrigger } from '../../../schemas';
import { OrganizationUsage } from '../../organization-usage-service';
import { createInvestigation } from './create-investigation';

export type RouteErrorGroupInput = {
	organizationId: string;
	projectId: string;
	errorGroupId: string;
	triggerReason: InvestigationTrigger;
	deployId: string;
	contextId: string;
};

export type RouteErrorGroupResult =
	| { action: 'spawned'; investigationId: string }
	| {
			action: 'skipped';
			reason: 'group_active' | 'insufficient_usage';
	  };

export const routeErrorGroup = async (
	input: RouteErrorGroupInput,
): Promise<RouteErrorGroupResult> => {
	const gate = await OrganizationUsage.assertCanStartAiWork(input.organizationId, input.contextId);
	if (!gate.ok) {
		return { action: 'skipped', reason: gate.code };
	}

	try {
		const investigationId = await db.transaction().execute((trx) =>
			createInvestigation(
				trx,
				{
					organizationId: input.organizationId,
					projectId: input.projectId,
					errorGroupId: input.errorGroupId,
					triggerReason: input.triggerReason,
					deployId: input.deployId,
				},
				input.contextId,
			),
		);

		return { action: 'spawned', investigationId };
	} catch (error) {
		if (!isUniqueViolation(error)) throw error;
		return { action: 'skipped', reason: 'group_active' };
	}
};
