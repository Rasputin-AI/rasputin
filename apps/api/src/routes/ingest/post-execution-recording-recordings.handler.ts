import { Elysia, t } from 'elysia';
import { publishExecutionRecordingCaptured } from '@/lib/execution-recording-live';
import { projectDsnPlugin, res } from '@/plugins';
import {
	MAX_EXECUTION_RECORDINGS_PER_BATCH,
	MAX_REDACT_KEY_LENGTH,
	MAX_REDACT_KEYS,
} from '~core/constants';
import type { ExecutionRecordingLiveEvent } from '~core/data-types';
import { db } from '~db';
import { runtimeExecutionStateSchema } from '~db/schemas';
import { bumpExecutionRecordingPolicy } from '~integrations/server';
import { persistExecutionRecording } from './lib/execution-recording/persist-execution-recording';
import { parseGzipJsonBody } from './lib/parse-gzip-json-body';

const reqDTO = t.Object({
	instance_id: t.String({ minLength: 1, maxLength: 64 }),
	recordings: t.Array(
		t.Object({
			session_id: t.String({ minLength: 1, maxLength: 64 }),
			execution_id: t.String({ minLength: 1, maxLength: 256 }),
			outcome: t.Union([t.Literal('success'), t.Literal('error')]),
			runtime_state: t.Unknown(),
			release: t.String({ minLength: 1, maxLength: 256 }),
			redact_keys: t.Optional(
				t.Array(t.String({ minLength: 1, maxLength: MAX_REDACT_KEY_LENGTH }), {
					maxItems: MAX_REDACT_KEYS,
				}),
			),
		}),
		{ maxItems: MAX_EXECUTION_RECORDINGS_PER_BATCH },
	),
});

const resDTO = t.Object({
	ok: t.Literal(true),
	received: t.Number(),
	rejected: t.Number(),
	completed_session_ids: t.Array(t.String()),
});

const { guard, plugin } = projectDsnPlugin;
export const postExecutionRecordingRecordingsHandler = new Elysia()
	.onParse(async ({ request, set }) => {
		try {
			return await parseGzipJsonBody(request);
		} catch (error) {
			if (error instanceof SyntaxError) {
				set.status = 400;
				return { error: error instanceof Error ? error.message : 'invalid recordings body' };
			}
			throw error;
		}
	})
	.use(plugin)
	.post(
		'/executionRecording/recordings',
		async ({ projectId, organizationId, res, body }) => {
			const now = new Date();
			let received = 0;
			let rejected = 0;
			const captured = new Map<string, ExecutionRecordingLiveEvent>();
			const completedSessionIds = new Set<string>();

			for (const recording of body.recordings) {
				const release = recording.release.trim();
				const parsed = runtimeExecutionStateSchema.safeParse(recording.runtime_state);

				if (!release || !parsed.success) {
					rejected++;
					continue;
				}

				const result = await db.transaction().execute(async (trx) => {
					return await persistExecutionRecording(trx, {
						organizationId,
						projectId,
						sessionId: recording.session_id,
						executionId: recording.execution_id,
						outcome: recording.outcome,
						runtimeState: parsed.data,
						release,
						redactKeys: recording.redact_keys,
						now,
					});
				});

				if (result.status === 'received') {
					received++;
					if (result.inserted) {
						captured.set(`${result.executionKey}\0${result.environment}`, {
							execution_key: result.executionKey,
							environment: result.environment,
							kind: 'recording_captured',
						});
					}

					if (result.completed) {
						completedSessionIds.add(result.sessionId);
						await bumpExecutionRecordingPolicy(projectId, result.environment);
					}

					continue;
				}

				if (result.status === 'full') {
					rejected++;
					completedSessionIds.add(result.sessionId);

					if (result.completed) {
						await bumpExecutionRecordingPolicy(projectId, result.environment);
					}

					continue;
				}

				rejected++;
			}

			for (const event of captured.values()) {
				void publishExecutionRecordingCaptured(projectId, event);
			}

			return res.ok({
				ok: true as const,
				received,
				rejected,
				completed_session_ids: [...completedSessionIds],
			});
		},
		{ ...guard, body: reqDTO, response: res(resDTO) },
	);
