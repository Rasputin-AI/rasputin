import { join } from 'node:path';
import { getTurn } from '../lib/get-turn';
import type { OpenCodeEvent, OpenCodeMessage } from '../lib/types';
import { createCompletionOutbox, type WorkspaceTurn } from './completion-outbox';

const TURN_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export default async function rasputinCompletionPlugin() {
	const callbackUrl = process.env.RASPUTIN_COMPLETION_URL;
	const token = process.env.RASPUTIN_COMPLETION_TOKEN;
	const password = process.env.OPENCODE_SERVER_PASSWORD;
	const serverUrl = process.env.RASPUTIN_WORKSPACE_URL;
	const machineId = process.env.RASPUTIN_MACHINE_ID;

	if (!callbackUrl || !token || !password || !serverUrl || !machineId) {
		throw new Error('Missing Rasputin completion configuration');
	}

	const request = async <T>(path: string, method = 'GET'): Promise<T> => {
		const url = new URL(path, serverUrl);
		url.searchParams.set('directory', '/repo');

		const response = await fetch(url, {
			method,
			headers: { Authorization: `Basic ${Buffer.from(`opencode:${password}`).toString('base64')}` },
			signal: AbortSignal.timeout(15_000),
		});

		if (!response.ok) throw new Error(`OpenCode completion check failed: ${response.status}`);

		return response.json() as Promise<T>;
	};

	const dataDir = process.env.RASPUTIN_COMPLETION_DIRECTORY ?? '/home/boxd/.local/share/rasputin';
	const postCompletion = async (turn: WorkspaceTurn) => {
		const response = await fetch(callbackUrl, {
			method: 'POST',
			headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({
				machineId,
				sessionId: turn.sessionId,
				promptId: turn.promptId,
				status: turn.status,
				failure: turn.failure,
			}),
			signal: AbortSignal.timeout(30_000),
		});

		const acknowledgment = (await response.json()) as {
			status?: string;
			payload?: { accepted?: boolean };
		} | null;

		return (
			response.ok &&
			acknowledgment?.status === 'success' &&
			acknowledgment.payload?.accepted === true
		);
	};

	const outbox = await createCompletionOutbox(join(dataDir, 'turns'), async (turn) => {
		try {
			return await postCompletion(turn);
		} catch {
			return false;
		}
	});

	let processing: Promise<void> = Promise.resolve();
	let checking: Promise<void> | undefined;
	let timer: ReturnType<typeof setTimeout>;
	let retryMs = 1_000;
	let disposed = false;

	const reconcile = async (turn: WorkspaceTurn) => {
		if (turn.state === 'pending') return;
		const statuses = await request<Record<string, { type: string }>>('/session/status');
		const busy = !!statuses[turn.sessionId] && statuses[turn.sessionId]?.type !== 'idle';
		const messages = await request<OpenCodeMessage[]>(`/session/${turn.sessionId}/message`);
		const native = getTurn(messages, turn.promptId, null);
		const running = busy && !native?.superseded;
		if (running && Date.now() < turn.startedAt + TURN_TIMEOUT_MS) return;
		// A delayed acknowledgment for an older turn must never abort the user's newer turn.
		if (running) await request(`/session/${turn.sessionId}/abort`, 'POST');

		const replies = native?.messages ?? [];
		if (!replies.length && Date.now() < turn.startedAt + 30_000) return;
		const complete =
			replies.length > 0 &&
			replies.every((message) => message.info.time.completed !== undefined || !!message.info.error);

		await outbox.save({
			...turn,
			state: 'pending',
			...(!complete || running
				? {
						status: 'failed' as const,
						failure: running
							? 'The agent exceeded the turn time limit.'
							: 'The workspace stopped before completing this turn.',
					}
				: {}),
		});
	};

	const serialize = (operation: () => Promise<void>) => {
		const task = processing.then(operation);
		// Keep a failed hook from blocking later completion events.
		processing = task.catch(() => {});
		return task;
	};

	const schedule = () => {
		clearTimeout(timer);
		if (!disposed && outbox.list().length) timer = setTimeout(() => void check(), retryMs);
	};

	const check = () => {
		checking ??= (async () => {
			try {
				// Public proxy traffic keeps Boxd awake while work or delivery is pending.
				// Stop after acknowledgment so the configured hibernation timer can apply.
				await request('/global/health');
				await serialize(async () => {
					for (const turn of outbox.list()) await reconcile(turn);
				});
				await outbox.flush();
			} catch (error) {
				console.error('Rasputin completion retry failed', error);
			}
		})().finally(() => {
			checking = undefined;
			retryMs = Math.min(retryMs * 2, 60_000);
			schedule();
		});
		return checking;
	};

	// Disk records and native history survive process restarts; SSE notifications do not.
	schedule();

	return {
		'chat.message': async (
			input: { sessionID: string },
			output: { message: { id: string; time: { created: number } } },
		) => {
			if (!/^msg_[0-9a-f]{12}_rasputin_[0-9a-f]{32}$/.test(output.message.id)) return;

			await serialize(async () => {
				if (outbox.list().some((turn) => turn.promptId === output.message.id))
					throw new Error('This turn has already been accepted by the workspace');
				await outbox.save({
					sessionId: input.sessionID,
					promptId: output.message.id,
					startedAt: output.message.time.created,
					state: 'running',
				});
			});

			retryMs = 1_000;
			schedule();
		},
		event: async ({ event }: { event: OpenCodeEvent }) => {
			if (!outbox.list().length) return;
			if (event.type !== 'session.idle' && event.type !== 'session.error') return;
			retryMs = 1_000;
			// Completion delivery must not hold up OpenCode's execution hooks.
			void check();
		},
		dispose: async () => {
			disposed = true;
			clearTimeout(timer);
			await checking;
			await processing;
		},
	};
}
