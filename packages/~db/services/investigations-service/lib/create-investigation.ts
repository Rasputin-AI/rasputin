import type { Transaction } from 'kysely';
import { INVESTIGATION_AGENT_VERSION, TABLES } from '~core/constants';
import { logger } from '~core/logger';
import type { DB } from '../../..';
import type { InvestigationTrigger } from '../../../schemas';
import { Conversations } from '../../conversations-service';

type CreateInvestigationInput = {
	organizationId: string;
	projectId: string;
	errorGroupId: string;
	triggerReason: InvestigationTrigger;
	deployId: string;
};

export const createInvestigation = async (
	trx: Transaction<DB>,
	input: CreateInvestigationInput,
	contextId: string,
): Promise<string> => {
	logger.debug('Creating investigation', contextId, { input });

	const previous = await trx
		.selectFrom(TABLES.Investigation)
		.select('id')
		.where('error_group_id', '=', input.errorGroupId)
		.orderBy('created_at', 'desc')
		.executeTakeFirst();

	const conversation = await Conversations.create(
		{
			organizationId: input.organizationId,
			projectId: input.projectId,
			agentKey: 'investigator',
		},
		trx,
	);

	const inv = await trx
		.insertInto(TABLES.Investigation)
		.values({
			organization_id: input.organizationId,
			conversation_id: conversation.id,
			project_id: input.projectId,
			error_group_id: input.errorGroupId,
			previous_investigation_id: previous?.id ?? null,
			trigger_reason: input.triggerReason,
			deploy_id: input.deployId,
			status: 'pending',
			agent_version: INVESTIGATION_AGENT_VERSION,
		})
		.returning('id')
		.executeTakeFirstOrThrow();

	logger.debug('Created investigation', contextId, { investigationId: inv.id });

	return inv.id;
};
