import { IngestEvent, IngestSummary } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectDsnPlugin, res } from '@/plugins';
import {
	EMBEDDING_LLM,
	JEV_LLM,
	MAX_INGEST_EVENTS,
	MAX_REDACT_KEY_LENGTH,
	MAX_REDACT_KEYS,
} from '~core/constants';
import { logger } from '~core/logger';
import { db } from '~db';
import { OrganizationLlmUsage } from '~db/services';
import { enqueueAlertDeployDetected, enqueueResolutionForCreatedDeploy } from '~queues';
import { claimIngestIdempotencyKey, enqueueIngestDetection, rememberDeployTip } from './lib';
import { prepareSemanticGroupingPlan } from './lib/error-grouping/semantic/assign-semantic-error-groups';
import { parseGzipJsonBody } from './lib/parse-gzip-json-body';
import { applyIngestPolicyRedaction } from './lib/redact-ingest-secrets/apply-ingest-policy-redaction';
import { runIngestBatch } from './lib/run-ingest-batch';

const reqDTO = t.Object({
	events: t.Array(IngestEvent, { maxItems: MAX_INGEST_EVENTS }),
	summaries: t.Optional(t.Array(IngestSummary, { maxItems: MAX_INGEST_EVENTS })),
	idempotency_key: t.Optional(t.String({ minLength: 1, maxLength: 128 })),
	sdk_version: t.Optional(t.String()),
	sdk_name: t.Optional(t.String()),
	redact_keys: t.Optional(
		t.Array(t.String({ minLength: 1, maxLength: MAX_REDACT_KEY_LENGTH }), {
			maxItems: MAX_REDACT_KEYS,
		}),
	),
});

const resDTO = t.Object({
	ok: t.Literal(true),
	received: t.Number(),
	event_grouping_refs: t.Array(t.Union([t.String(), t.Null()])),
	summary_grouping_refs: t.Array(t.Union([t.String(), t.Null()])),
});

const { guard, plugin } = projectDsnPlugin;
export const postIngestHandler = new Elysia()
	.onParse(async ({ request, set }) => {
		try {
			return await parseGzipJsonBody(request);
		} catch (error) {
			if (error instanceof SyntaxError) {
				set.status = 400;
				return { error: error instanceof Error ? error.message : 'invalid ingest body' };
			}
			throw error;
		}
	})
	.use(plugin)
	.post(
		'/',
		async ({ projectId, organizationId, res, body, contextId }) => {
			const { events } = body;
			const summaries = body.summaries ?? [];

			if (events.length > MAX_INGEST_EVENTS) {
				return res.badRequest(`Events exceeds max of ${MAX_INGEST_EVENTS}`);
			}

			if (summaries.length > MAX_INGEST_EVENTS) {
				return res.badRequest(`Summaries exceeds max of ${MAX_INGEST_EVENTS}`);
			}

			if (body.sdk_version ?? body.sdk_name) {
				logger.debug('Ingest batch from SDK', contextId, {
					sdk_version: body.sdk_version ?? null,
					sdk_name: body.sdk_name ?? null,
				});
			}

			applyIngestPolicyRedaction(events, body.redact_keys);

			const groupingPlan = await prepareSemanticGroupingPlan({
				organizationId,
				projectId,
				events,
				summaries,
				contextId,
			});

			const batch = await db.transaction().execute(async (trx) => {
				if (body.idempotency_key) {
					const claimed = await claimIngestIdempotencyKey(trx, body.idempotency_key);
					if (!claimed) {
						return {
							duplicate: true as const,
							tips: [],
							detection: [],
							createdDeploys: new Map<string, string>(),
							alertDeployIds: [],
							eventGroupingRefs: events.map(() => null),
							summaryGroupingRefs: summaries.map(() => null),
							embeddingInputTokens: 0,
							groupingInputTokens: 0,
							groupingOutputTokens: 0,
							groupingRequestCount: 0,
						};
					}
				}

				const result = await runIngestBatch(trx, {
					organizationId,
					projectId,
					events,
					summaries,
					contextId,
					groupingPlan,
				});
				return { duplicate: false as const, ...result };
			});

			if (!batch.duplicate) {
				for (const tip of batch.tips) {
					rememberDeployTip(projectId, tip.environment, tip.release, tip.deployId);
				}

				try {
					await enqueueIngestDetection(batch.detection, projectId);
					for (const deployId of batch.createdDeploys.keys()) {
						await enqueueResolutionForCreatedDeploy(deployId);
					}
					for (const deployId of batch.alertDeployIds) {
						await enqueueAlertDeployDetected(deployId);
					}
				} catch (error) {
					logger.error('Failed to enqueue after ingest commit', contextId, {
						error: error instanceof Error ? error.message : 'unknown',
					});
				}
			}

			try {
				if (batch.embeddingInputTokens > 0) {
					await OrganizationLlmUsage.record({
						organizationId,
						projectId,
						usageKind: 'ingest_embedding',
						gateway: EMBEDDING_LLM.gateway,
						provider: EMBEDDING_LLM.provider,
						region: EMBEDDING_LLM.region,
						canonicalModel: EMBEDDING_LLM.canonicalModel,
						providerModelId: EMBEDDING_LLM.modelId,
						inputTokens: batch.embeddingInputTokens,
						outputTokens: 0,
						requestCount: 1,
						contextId,
					});
				}

				if (batch.groupingRequestCount > 0) {
					await OrganizationLlmUsage.record({
						organizationId,
						projectId,
						usageKind: 'ingest_grouping',
						gateway: JEV_LLM.gateway,
						provider: JEV_LLM.provider,
						region: JEV_LLM.region,
						canonicalModel: JEV_LLM.canonicalModel,
						providerModelId: JEV_LLM.modelId,
						inputTokens: batch.groupingInputTokens,
						outputTokens: batch.groupingOutputTokens,
						requestCount: batch.groupingRequestCount,
						contextId,
					});
				}
			} catch (error) {
				logger.error('Failed to record ingest LLM usage after commit', contextId, {
					error: error instanceof Error ? error.message : 'unknown',
				});
			}

			return res.ok({
				ok: true,
				received: events.length,
				event_grouping_refs: batch.eventGroupingRefs,
				summary_grouping_refs: batch.summaryGroupingRefs,
			});
		},
		{ ...guard, body: reqDTO, response: res(resDTO) },
	);
