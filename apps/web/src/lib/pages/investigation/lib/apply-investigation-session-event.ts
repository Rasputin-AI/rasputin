import type { InvestigationSessionEvent, InvestigationSessionSchema } from '~core/data-types';
import { mergeInvestigationPart } from './merge-investigation-part';

export const isInvestigationSessionIdle = (event: InvestigationSessionEvent) =>
	event.type === 'session.idle' ||
	(event.type === 'session.snapshot' && event.properties.status.type === 'idle');

export const mergeInvestigationHistory = (
	current: InvestigationSessionSchema | null,
	next: InvestigationSessionSchema,
) => {
	if (!current || current.conversationId !== next.conversationId) return next;

	const messages = new Map(current.messages.map((message) => [message.id, message]));
	for (const message of next.messages) messages.set(message.id, message);

	const revisions = new Map(current.revisions.map((revision) => [revision.id, revision]));
	for (const revision of next.revisions) revisions.set(revision.id, revision);

	return {
		...next,
		before:
			current.messages[0] &&
			next.messages[0] &&
			BigInt(current.messages[0].position) <= BigInt(next.messages[0].position)
				? current.before
				: next.before,
		messages: [...messages.values()].sort((a, b) =>
			BigInt(a.position) < BigInt(b.position) ? -1 : 1,
		),
		revisions: [...revisions.values()],
	};
};

export const applyInvestigationSessionEvent = (
	session: InvestigationSessionSchema | null,
	event: InvestigationSessionEvent,
): InvestigationSessionSchema | null => {
	if (event.type === 'session.snapshot') {
		return mergeInvestigationHistory(session, event.properties);
	}
	if (!session) return null;

	if (event.type === 'message.updated') {
		const { message } = event.properties;
		if (message.conversation_id !== session.conversationId) return session;

		return {
			...session,
			messages: session.messages.map((current) => (current.id === message.id ? message : current)),
		};
	}

	if (event.type === 'session.status') return { ...session, status: event.properties.status };

	if (
		event.type === 'message.part.updated' ||
		event.type === 'message.part.removed' ||
		event.type === 'message.text.delta'
	) {
		return {
			...session,
			messages: session.messages.map((message) => {
				if (message.id !== event.properties.messageId) return message;

				let parts = message.content.parts;
				if (event.type === 'message.part.updated') {
					const next = event.properties.part;

					const part = mergeInvestigationPart(
						parts.find((current) => current.id === next.id),
						next,
					);

					parts = parts.some((current) => current.id === part.id)
						? parts.map((current) => (current.id === part.id ? part : current))
						: [...parts, part];
				} else if (event.type === 'message.part.removed') {
					parts = parts.filter((part) => part.id !== event.properties.partId);
				} else {
					parts = parts.map((part) =>
						part.id === event.properties.partId &&
						(part.type === 'text' || part.type === 'reasoning')
							? { ...part, text: part.text + event.properties.delta }
							: part,
					);
				}

				return { ...message, content: { ...message.content, parts } };
			}),
		};
	}

	return session;
};
