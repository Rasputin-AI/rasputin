import type { BillingBlockCode } from '~core/constants';
import type { InvestigationSessionSchema } from '~core/data-types';
import {
	applyInvestigationSessionEvent,
	mergeInvestigationHistory,
} from './apply-investigation-session-event';
import {
	fetchInvestigationSession,
	sendInvestigationMessage,
	stopInvestigationTurn,
} from './investigation-session';
import { watchInvestigationSession } from './watch-investigation-session';

export type InvestigationConversation = ReturnType<typeof createInvestigationConversation>;

export const createInvestigationConversation = (
	investigationId: string,
	onTurnFinished: () => void,
) => {
	let session = $state.raw<InvestigationSessionSchema | null>(null);
	let liveReplyIds = $state.raw<ReadonlySet<string>>(new Set());
	let initialRun = false;
	let resolved = false;

	const state = $state({
		ready: false,
		loading: true,
		loadingOlder: false,
		error: null as string | null,
		actionError: null as string | null,
		sending: false,
		stopping: false,
	});

	let disposed = false;
	let awaitingCompletion = false;
	let seededFromInvestigation = false;
	let loadVersion = 0;
	let disconnect: (() => void) | undefined;
	let retryTimer: ReturnType<typeof setTimeout> | undefined;

	const cancelConnection = () => {
		disconnect?.();
		disconnect = undefined;
		clearTimeout(retryTimer);
	};

	const retryConnection = () => {
		if (!disposed) retryTimer = setTimeout(() => void refresh(), 4_000);
	};

	const finishTurn = () => {
		if (!awaitingCompletion) return;
		awaitingCompletion = false;
		initialRun = false;
		onTurnFinished();
	};

	const refresh = async () => {
		if (disposed) return;
		cancelConnection();

		const version = ++loadVersion;
		try {
			const result = await fetchInvestigationSession(investigationId);
			if (disposed || version !== loadVersion) return;

			if (!result.session) {
				if (result.status === 503) {
					retryConnection();
					return;
				}
				state.error = result.message;
				state.ready = true;
				return;
			}

			session = mergeInvestigationHistory(session, {
				...result.session,
				readOnly: resolved || result.session.readOnly,
				canSendMessage: !resolved && result.session.canSendMessage,
			});

			state.error = null;
			state.ready = true;

			if (session.status.type === 'idle') {
				finishTurn();
				return;
			}

			awaitingCompletion = true;

			const replies = session.messages.filter(
				(message) =>
					message.role === 'assistant' && ['pending', 'running'].includes(message.status),
			);

			liveReplyIds = new Set([...liveReplyIds, ...replies.map((message) => message.id)]);
			if (!session.readOnly) {
				if (!session.workspaceReady) {
					retryConnection();
					return;
				}

				disconnect = watchInvestigationSession({
					investigationId,
					onEvent: (event) => {
						if (disposed || version !== loadVersion) return;
						session = applyInvestigationSessionEvent(session, event);
					},
					onIdle: () => {
						if (disposed || version !== loadVersion) return;
						cancelConnection();
						// The final SSE snapshot already includes the persisted turn.
						finishTurn();
					},
					onError: () => {
						if (version === loadVersion) retryConnection();
					},
				});
			}
		} catch {
			if (!disposed && version === loadVersion) retryConnection();
		} finally {
			if (!disposed && version === loadVersion) state.loading = false;
		}
	};

	const loadOlder = async () => {
		if (!session?.before || state.loadingOlder) return;
		state.loadingOlder = true;
		try {
			const result = await fetchInvestigationSession(investigationId, session.before);

			if (disposed) return;
			if (!result.session) throw new Error(result.message);

			const merged = mergeInvestigationHistory(session, result.session);
			session = {
				...session,
				messages: merged.messages,
				revisions: merged.revisions,
				before: result.session.before,
			};
		} catch (error) {
			state.actionError =
				error instanceof Error ? error.message : 'Could not load earlier messages.';
		} finally {
			state.loadingOlder = false;
		}
	};

	const updateInvestigation = (nextInitialRun: boolean, nextResolved: boolean) => {
		initialRun = nextInitialRun;
		resolved = nextResolved;

		if (resolved && session) {
			cancelConnection();
			session = { ...session, readOnly: true, canSendMessage: false };
		}

		if (seededFromInvestigation) return;
		seededFromInvestigation = true;
		if (!nextInitialRun) return;

		// Session starts before metadata; an already-idle workspace may still be the initial turn.
		awaitingCompletion = true;
		if (session?.status.type === 'idle') finishTurn();
	};

	const send = async (
		text: string,
	): Promise<{ ok: true } | { ok: false; message?: string; code?: BillingBlockCode }> => {
		if (!session?.canSendMessage || initialRun || resolved || state.sending) {
			return { ok: false as const };
		}
		state.sending = true;
		state.actionError = null;

		try {
			const result = await sendInvestigationMessage(investigationId, text);
			if (!result.ok) {
				if (!result.code) state.actionError = result.message;
				if (!disposed) await refresh();
				return result;
			}

			if (!disposed) await refresh();
			return { ok: true as const };
		} catch (error) {
			state.actionError = error instanceof Error ? error.message : 'Could not send your message.';
			if (!disposed) await refresh();

			return { ok: false as const };
		} finally {
			state.sending = false;
		}
	};

	const stop = async () => {
		if (state.stopping || resolved) return;
		state.stopping = true;
		state.actionError = null;

		try {
			await stopInvestigationTurn(investigationId);
			if (!disposed) await refresh();
		} catch (error) {
			state.actionError = error instanceof Error ? error.message : 'Could not stop the agent.';
		} finally {
			state.stopping = false;
		}
	};

	return {
		state,
		get session() {
			return session;
		},
		isLiveMessage: (id: string) => liveReplyIds.has(id),
		refresh,
		loadOlder,
		updateInvestigation,
		send,
		stop,
		dispose: () => {
			disposed = true;
			cancelConnection();
		},
	};
};
