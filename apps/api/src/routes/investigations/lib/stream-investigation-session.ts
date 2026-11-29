import type { ActiveConversationTurn, InvestigationSessionEvent } from '~core/data-types';
import { Conversations } from '~db/services';
import { OpenCodeClient, type OpenCodeEvent, type OpenCodeMessage } from '~integrations/server';
import { isRecord } from '~utils/is-record';
import { loadInvestigationSession } from './load-investigation-session';
import type { InvestigationWorkspace } from './load-investigation-workspace';

const encoder = new TextEncoder();

const encode = (event: InvestigationSessionEvent) => {
	return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
};

const isOpenCodeIdle = (event: OpenCodeEvent) => {
	return (
		event.type === 'session.idle' ||
		(event.type === 'session.status' &&
			isRecord(event.properties.status) &&
			event.properties.status.type === 'idle')
	);
};

export const streamInvestigationSession = async (
	workspace: InvestigationWorkspace,
	client: OpenCodeClient,
	signal: AbortSignal,
): Promise<Response> => {
	if (!workspace.sessionId) throw new Error('The workspace is not ready');

	const body = new ReadableStream<Uint8Array>({
		async start(controller) {
			const emit = (event: InvestigationSessionEvent) => {
				controller.enqueue(encode(event));
			};

			try {
				let snapshot = await loadInvestigationSession(workspace);
				emit({ type: 'session.snapshot', properties: snapshot });

				if (snapshot.status.type === 'idle' && !workspace.initialRun) {
					emit({ type: 'session.idle', properties: {} });
					controller.close();
					return;
				}

				const events = await client.events(workspace.sessionId!, signal);
				const reader = events.getReader();
				let active: ActiveConversationTurn | null = await Conversations.loadTurn(
					workspace.conversationId,
				);
				const messages: OpenCodeMessage[] = await client.getMessages(workspace.sessionId!);
				const turn = active
					? OpenCodeClient.getTurn(
							messages,
							active.prompt.source_message_ids[0] ?? null,
							active.previousPromptId,
						)
					: null;
				const assistantIds = new Set(turn?.messages.map((message) => message.info.id));

				try {
					while (true) {
						const { done, value: event } = await reader.read();
						if (done || !event) break;

						if (!active && event.type === 'message.updated') {
							active = await Conversations.loadTurn(workspace.conversationId);
						}

						if (active) {
							const update = OpenCodeClient.projectEvent(event, active.reply.id, assistantIds);
							if (update) emit(update);
						}

						if (
							event.type === 'session.status' &&
							isRecord(event.properties.status) &&
							event.properties.status.type === 'retry'
						) {
							const status = event.properties.status;
							emit({
								type: 'session.status',
								properties: {
									status: {
										type: 'retry',
										attempt: Number(status.attempt),
										message: String(status.message),
										next: Number(status.next),
									},
								},
							});
						}

						if (isOpenCodeIdle(event)) {
							snapshot = await loadInvestigationSession(workspace);
							emit({ type: 'session.snapshot', properties: snapshot });
							await reader.cancel().catch(() => {});
							emit({ type: 'session.idle', properties: {} });
							controller.close();
							return;
						}
					}
					if (!signal.aborted) controller.close();
				} finally {
					await reader.cancel().catch(() => {});
				}
			} catch (error) {
				controller.error(error);
			}
		},
	});

	return new Response(body, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache, no-transform',
			'X-Accel-Buffering': 'no',
		},
	});
};
