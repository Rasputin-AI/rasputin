import type { ConversationPart } from '~db/schemas';

export const mergeInvestigationPart = (
	previous: ConversationPart | undefined,
	next: ConversationPart,
) => {
	if (
		previous?.type === 'todos' &&
		previous.items.length &&
		(next.type === 'todos' ||
			(next.type === 'tool' && ['todowrite', 'todoread'].includes(next.name))) &&
		['pending', 'running'].includes(next.status) &&
		(next.type !== 'todos' || !next.items.length)
	) {
		return { ...previous, status: next.status, details: next.details };
	}

	return next;
};
