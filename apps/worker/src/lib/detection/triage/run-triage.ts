import { JEV_LLM, TRIAGE_LLM } from '~core/constants';
import { logger } from '~core/logger';
import { OrganizationLlmUsage } from '~db/services';
import { buildTriageModelInputs } from './build-triage-model-inputs';
import { chunkTriageInputs, estimateJevTriageTokens } from './chunk-triage-inputs';
import { classifyTriageChunk } from './classify-triage-chunk';
import { headlineTriageChunk } from './headline-triage-chunk';
import type { TriageWorkItem } from './triage-types';
import type { TriageVerdict } from './triage-verdict-types';

const recordTriageUsage = async (input: {
	organizationId: string;
	projectId: string;
	contextId: string;
	model: typeof JEV_LLM | typeof TRIAGE_LLM;
	inputTokens: number;
	outputTokens: number;
}): Promise<void> => {
	await OrganizationLlmUsage.record({
		organizationId: input.organizationId,
		projectId: input.projectId,
		usageKind: 'triage',
		gateway: input.model.gateway,
		provider: input.model.provider,
		region: input.model.region,
		canonicalModel: input.model.canonicalModel,
		providerModelId: input.model.modelId,
		inputTokens: input.inputTokens,
		outputTokens: input.outputTokens,
		requestCount: 1,
		contextId: input.contextId,
	});
};

export const runTriage = async (
	work: TriageWorkItem[],
	contextId: string,
): Promise<TriageVerdict[]> => {
	logger.debug('Running triage', contextId, { workCount: work.length });
	if (work.length === 0) return [];

	const organizationId = work[0]?.organization_id;
	const projectId = work[0]?.project_id;
	if (!organizationId || !projectId) {
		throw new Error('Triage work must include organization_id and project_id');
	}

	const tickGroupIds = new Set(work.map((item) => item.id));
	const chunks = chunkTriageInputs(buildTriageModelInputs(work, contextId));
	const verdicts: TriageVerdict[] = [];

	for (const chunk of chunks) {
		logger.debug('Requesting triage verdicts', contextId, {
			chunkSize: chunk.length,
			estimatedJevTokens: estimateJevTriageTokens(chunk),
		});

		const classified = await classifyTriageChunk(chunk, contextId);
		await recordTriageUsage({
			organizationId,
			projectId,
			contextId,
			model: JEV_LLM,
			inputTokens: classified.inputTokens,
			outputTokens: classified.outputTokens,
		});

		const headlined = await headlineTriageChunk(chunk, contextId);
		await recordTriageUsage({
			organizationId,
			projectId,
			contextId,
			model: TRIAGE_LLM,
			inputTokens: headlined.inputTokens,
			outputTokens: headlined.outputTokens,
		});

		for (const item of classified.classifications) {
			verdicts.push({
				...item,
				headline: headlined.headlines.get(item.group_id) ?? '',
			});
		}
	}

	const sanitized = verdicts.filter((verdict) => tickGroupIds.has(verdict.group_id));

	logger.debug('Sanitized triage verdicts', contextId, {
		sanitizedVerdicts: sanitized,
		verdictCount: sanitized.length,
	});

	return sanitized;
};
