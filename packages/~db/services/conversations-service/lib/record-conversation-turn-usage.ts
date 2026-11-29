import type { Transaction } from 'kysely';
import { INVESTIGATION_LLM } from '~core/constants';
import env from '~env';
import type { DB } from '../../..';
import type { ConversationSchema, InvestigationSchema } from '../../../schemas';
import { priceLlmTokens } from '../../organization-llm-usage-service/lib/price-llm-tokens';
import { recordOrganizationLlmUsage } from '../../organization-llm-usage-service/lib/record-organization-llm-usage';
import { debitOrganizationCredits } from '../../organization-usage-service/lib/debit-organization-credits';
import type { CompleteConversationTurnInput } from './complete-conversation-turn';

export const recordConversationTurnUsage = async (
	trx: Transaction<DB>,
	input: CompleteConversationTurnInput,
	conversation: Pick<ConversationSchema, 'organization_id' | 'project_id'>,
	investigation: Pick<InvestigationSchema, 'id' | 'agent_version'> | undefined,
	initial: boolean,
) => {
	if (input.usage.requestCount === 0) return;

	const usage = {
		organizationId: conversation.organization_id,
		projectId: conversation.project_id,
		investigationId: investigation?.id ?? null,
		conversationMessageId: input.replyId,
		usageKind: initial && investigation ? ('investigation' as const) : ('conversation' as const),
		gateway: INVESTIGATION_LLM[env.ENVIRONMENT].gateway,
		provider: INVESTIGATION_LLM[env.ENVIRONMENT].provider,
		region: INVESTIGATION_LLM[env.ENVIRONMENT].region,
		canonicalModel: INVESTIGATION_LLM[env.ENVIRONMENT].canonicalModel,
		providerModelId: input.reply.model_id ?? INVESTIGATION_LLM[env.ENVIRONMENT].modelId,
		agentVersion: investigation?.agent_version ?? null,
		contextId: input.contextId,
		...input.usage,
	};

	await recordOrganizationLlmUsage(usage, trx);

	const costUsd = await priceLlmTokens(trx, {
		gateway: usage.gateway,
		provider: usage.provider,
		region: usage.region,
		canonicalModel: usage.canonicalModel,
		inputTokens: usage.inputTokens,
		outputTokens: usage.outputTokens,
		cacheReadTokens: usage.cacheReadTokens ?? 0,
		cacheWriteTokens: usage.cacheWriteTokens ?? 0,
		at: new Date(),
	});

	if (costUsd == null || costUsd <= 0) return;

	await debitOrganizationCredits(trx, {
		organizationId: conversation.organization_id,
		amountUsd: costUsd,
		source: 'llm',
		idempotencyKey: `debit:llm:${input.replyId}`,
		investigationId: investigation?.id ?? null,
		conversationMessageId: input.replyId,
	});
};
