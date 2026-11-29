import { randomUUID } from 'node:crypto';
import {
	CreateExecutionRecordingSessionPayload,
	Environment,
	ExecutionRecorderSessionOverrides,
} from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import {
	DEFAULT_EXECUTION_RECORDING_COUNT,
	DEFAULT_EXECUTION_RECORDING_DURATION_MS,
	MAX_EXECUTION_RECORDING_COUNT,
	MAX_EXECUTION_RECORDING_DURATION_MS,
	MAX_EXECUTION_RECORDING_KEY_LENGTH,
	MIN_EXECUTION_RECORDING_DURATION_MS,
} from '~core/constants';
import {
	buildExecutionKey,
	isRecordableExecutionKind,
	parseExecutionKey,
} from '~core/lib/execution-recording-key';
import { db } from '~db';
import { isUniqueViolation } from '~db/helpers';
import { ExecutionRecordingSessions, ExecutionTypes } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { enqueueExpireExecutionRecordingSession } from '~queues';
import { clampSettingsOverrides } from '../ingest/lib/execution-recording/clamp-settings-overrides';

const reqDTO = t.Object({
	environment: Environment,
	execution_key: t.String({ minLength: 1, maxLength: MAX_EXECUTION_RECORDING_KEY_LENGTH }),
	count: t.Optional(t.Number({ minimum: 1, maximum: MAX_EXECUTION_RECORDING_COUNT })),
	duration_ms: t.Optional(
		t.Number({
			minimum: MIN_EXECUTION_RECORDING_DURATION_MS,
			maximum: MAX_EXECUTION_RECORDING_DURATION_MS,
		}),
	),
	overrides: t.Optional(ExecutionRecorderSessionOverrides),
});

const { guard, plugin } = userPlugin;
export const postExecutionRecordingSessionHandler = new Elysia().use(plugin).post(
	'/:projectId',
	async ({ session, userId, res, params, body }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const environment = body.environment;
		const parsed = parseExecutionKey(body.execution_key.trim());
		if (!parsed || !isRecordableExecutionKind(parsed.kind)) {
			return res.badRequest('a valid execution_key is required');
		}

		const executionKey = buildExecutionKey({
			kind: parsed.kind,
			httpMethod: parsed.http_method ?? undefined,
			route: parsed.route ?? undefined,
			name: parsed.name ?? undefined,
		});

		const canonical = executionKey ? parseExecutionKey(executionKey) : undefined;
		if (!executionKey || !canonical) {
			return res.badRequest('a valid execution_key is required');
		}

		const count = Math.min(
			MAX_EXECUTION_RECORDING_COUNT,
			Math.max(1, body.count ?? DEFAULT_EXECUTION_RECORDING_COUNT),
		);

		const durationMs = Math.min(
			MAX_EXECUTION_RECORDING_DURATION_MS,
			Math.max(
				MIN_EXECUTION_RECORDING_DURATION_MS,
				body.duration_ms ?? DEFAULT_EXECUTION_RECORDING_DURATION_MS,
			),
		);

		const overrides = clampSettingsOverrides(body.overrides);
		const now = new Date();
		const expiresAt = new Date(now.getTime() + durationMs);
		const sessionId = randomUUID();

		let executionTypeId: string;
		try {
			const created = await db.transaction().execute(async (trx) => {
				const typeId = await ExecutionTypes.ensure(trx, {
					projectId: params.projectId,
					organizationId,
					environment,
					executionKey,
					parsed: canonical,
				});

				const inserted = await ExecutionRecordingSessions.insert(trx, {
					sessionId,
					projectId: params.projectId,
					organizationId,
					environment,
					executionKey,
					requestedCount: count,
					expiresAt,
					overrides,
					createdBy: userId,
					now,
				});

				if (!inserted) return { ok: false as const };
				return { ok: true as const, typeId };
			});

			if (!created.ok) {
				return res.badRequest(
					'This session would capture more recordings than remain in this period',
				);
			}

			executionTypeId = created.typeId;
		} catch (error) {
			if (isUniqueViolation(error)) {
				return res.conflict('An active session already exists for this execution type');
			}
			throw error;
		}

		await bumpExecutionRecordingPolicy(params.projectId, environment);
		await enqueueExpireExecutionRecordingSession(sessionId, expiresAt.getTime() - Date.now());

		return res.ok({
			id: sessionId,
			execution_type_id: executionTypeId,
			status: 'active' as const,
			requested_count: count,
			expires_at: expiresAt,
		});
	},
	{
		...guard,
		params: t.Object({ projectId: t.String() }),
		body: reqDTO,
		response: res(CreateExecutionRecordingSessionPayload),
	},
);
