import { Environment } from '@schemas';
import { Elysia, t } from 'elysia';
import { projectDsnPlugin, res } from '@/plugins';
import {
	MAX_ACTIVATION_DURATION_MS,
	MAX_EXECUTION_RECORDING_KEY_LENGTH,
	MIN_ACTIVATION_DURATION_MS,
} from '~core/constants';
import { db } from '~db';
import { ExecutionRecordingActivations } from '~db/services';
import { bumpExecutionRecordingPolicy } from '~integrations/server';

const reqDTO = t.Object({
	environment: Environment,
	execution_key: t.String({ minLength: 1, maxLength: MAX_EXECUTION_RECORDING_KEY_LENGTH }),
	activated_at: t.String({ minLength: 1 }),
	expires_at: t.String({ minLength: 1 }),
	duration_ms: t.Number({
		minimum: MIN_ACTIVATION_DURATION_MS,
		maximum: MAX_ACTIVATION_DURATION_MS,
	}),
});

const resDTO = t.Object({
	ok: t.Literal(true),
	expires_at: t.String(),
	stored: t.Boolean(),
});

const { guard, plugin } = projectDsnPlugin;
export const postExecutionRecordingActivateHandler = new Elysia().use(plugin).post(
	'/executionRecording/activate',
	async ({ projectId, organizationId, res, body }) => {
		const environment = body.environment;
		const executionKey = body.execution_key.trim();
		if (!executionKey) {
			return res.badRequest('execution_key is required');
		}

		const activatedAt = new Date(body.activated_at);
		const expiresAt = new Date(body.expires_at);
		if (Number.isNaN(activatedAt.getTime()) || Number.isNaN(expiresAt.getTime())) {
			return res.badRequest('activated_at and expires_at must be ISO timestamps');
		}

		await ExecutionRecordingActivations.reapExpired(db, projectId, environment, new Date());

		const result = await ExecutionRecordingActivations.upsert(db, {
			organizationId,
			projectId,
			environment,
			executionKey,
			activatedAt,
			expiresAt,
			durationMs: body.duration_ms,
		});

		if (result.stored) await bumpExecutionRecordingPolicy(projectId, environment);

		return res.ok({
			ok: true as const,
			expires_at: result.expiresAt.toISOString(),
			stored: result.stored,
		});
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
