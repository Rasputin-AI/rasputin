import {
	Environment,
	ExecutionRecorderSessionOverrides,
	ExecutionRecorderSettings,
} from '@schemas';
import { Elysia, t } from 'elysia';
import { getExecutionRecordingStringCache } from '@/lib/execution-recording-string-cache';
import { projectDsnPlugin, res } from '@/plugins';
import { db } from '~db';
import { syncExecutionRecording } from './lib/execution-recording/sync-execution-recording';
import { parseGzipJsonBody } from './lib/parse-gzip-json-body';

const reqDTO = t.Object({
	environment: Environment,
	instance: t.Object({
		id: t.String({ minLength: 1, maxLength: 64 }),
		sdk_name: t.String({ minLength: 1, maxLength: 128 }),
		sdk_version: t.String({ minLength: 1, maxLength: 64 }),
		release: t.String({ minLength: 1, maxLength: 256 }),
		pid: t.Optional(t.Union([t.Number(), t.Null()])),
		started_at: t.String({ minLength: 1 }),
		reported_mode: t.Union([t.Literal('full'), t.Literal('adaptive')]),
		reported_settings: ExecutionRecorderSettings,
		capabilities: t.Array(t.String({ minLength: 1, maxLength: 64 }), { maxItems: 16 }),
	}),
});

const resDTO = t.Object({
	server_time: t.String(),
	activations: t.Array(
		t.Object({
			execution_key: t.String(),
			expires_at: t.String(),
		}),
	),
	sessions: t.Array(
		t.Object({
			id: t.String(),
			execution_key: t.String(),
			expires_at: t.String(),
			requested_count: t.Number(),
			overrides: t.Union([ExecutionRecorderSessionOverrides, t.Null()]),
			status: t.String(),
		}),
	),
});

const { guard, plugin } = projectDsnPlugin;
export const postExecutionRecordingSyncHandler = new Elysia()
	.onParse(async ({ request, set }) => {
		try {
			return await parseGzipJsonBody(request);
		} catch (error) {
			if (error instanceof SyntaxError) {
				set.status = 400;
				return { error: error instanceof Error ? error.message : 'invalid sync body' };
			}
			throw error;
		}
	})
	.use(plugin)
	.post(
		'/executionRecording/sync',
		async ({ projectId, organizationId, res, body, contextId }) => {
			const environment = body.environment;
			const instanceId = body.instance.id.trim();
			if (!instanceId) {
				return res.badRequest('instance.id is required');
			}

			const startedAt = new Date(body.instance.started_at);
			if (Number.isNaN(startedAt.getTime())) {
				return res.badRequest('instance.started_at must be an ISO timestamp');
			}

			const release = body.instance.release.trim();
			if (!release) {
				return res.badRequest('instance.release is required');
			}

			const now = new Date();
			const payload = await syncExecutionRecording({
				db,
				cache: getExecutionRecordingStringCache(),
				projectId,
				organizationId,
				environment,
				instance: {
					id: instanceId,
					sdkName: body.instance.sdk_name.trim(),
					sdkVersion: body.instance.sdk_version.trim(),
					release,
					pid: body.instance.pid ?? null,
					startedAt,
					reportedMode: body.instance.reported_mode,
					reportedSettings: body.instance.reported_settings,
					capabilities: body.instance.capabilities,
				},
				now,
				contextId,
			});

			return res.ok({
				server_time: payload.server_time,
				activations: payload.activations,
				sessions: payload.sessions,
			});
		},
		{ ...guard, body: reqDTO, response: res(resDTO) },
	);
