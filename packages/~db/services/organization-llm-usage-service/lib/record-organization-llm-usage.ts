import type { Transaction } from 'kysely';
import { TABLES } from '~core/constants';
import { logger } from '~core/logger';
import { db } from '../../..';
import type { OrganizationLlmUsageKind } from '../../../schemas';
import type { DB } from '../../../types';

type RecordOrganizationLlmUsageInput = {
	organizationId: string;
	projectId: string | null;
	investigationId?: string | null;
	conversationMessageId?: string | null;
	usageKind: OrganizationLlmUsageKind;
	gateway: string;
	provider: string;
	region: string;
	canonicalModel: string;
	providerModelId: string;
	agentVersion?: string | null;
	inputTokens: number;
	outputTokens: number;
	cacheReadTokens?: number;
	cacheWriteTokens?: number;
	requestCount?: number;
	contextId: string;
};

export const recordOrganizationLlmUsage = async (
	input: RecordOrganizationLlmUsageInput,
	trx?: Transaction<DB>,
): Promise<void> => {
	const { contextId } = input;

	logger.info('Recording organization LLM usage', contextId, {
		usageKind: input.usageKind,
		organizationId: input.organizationId,
		projectId: input.projectId,
		investigationId: input.investigationId ?? null,
		conversationMessageId: input.conversationMessageId ?? null,
		inputTokens: input.inputTokens,
		outputTokens: input.outputTokens,
		requestCount: input.requestCount ?? 1,
	});

	await (trx ?? db)
		.insertInto(TABLES.OrganizationLlmUsage)
		.values({
			organization_id: input.organizationId,
			project_id: input.projectId,
			investigation_id: input.investigationId ?? null,
			conversation_message_id: input.conversationMessageId ?? null,
			usage_kind: input.usageKind,
			gateway: input.gateway,
			provider: input.provider,
			region: input.region,
			canonical_model: input.canonicalModel,
			provider_model_id: input.providerModelId,
			agent_version: input.agentVersion ?? null,
			input_tokens: input.inputTokens,
			output_tokens: input.outputTokens,
			cache_read_tokens: input.cacheReadTokens ?? 0,
			cache_write_tokens: input.cacheWriteTokens ?? 0,
			request_count: input.requestCount ?? 1,
		})
		.execute();

	logger.debug('Recorded organization LLM usage', contextId, {
		usageKind: input.usageKind,
		investigationId: input.investigationId ?? null,
	});
};
