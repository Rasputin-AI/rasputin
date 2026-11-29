import type {
	ConversationMessageSchema,
	ConversationPart,
	ConversationReportRevision,
	ConversationRevisionSchema,
	ConversationToolPart,
} from '~db/schemas';

export type InvestigationConversationEntry = { messageId: string } & (
	| { type: 'message'; id: string; message: ConversationMessageSchema }
	| { type: 'report'; id: string; revision: ConversationReportRevision }
	| { type: 'exploration'; id: string; parts: ConversationToolPart[] }
	| { type: 'tool'; id: string; part: ConversationToolPart }
	| { type: 'tasks'; id: string; part: Extract<ConversationPart, { type: 'todos' }> }
);

export const hasInvestigationText = (
	part: ConversationPart,
): part is Extract<ConversationPart, { type: 'text' | 'reasoning' }> => {
	return (part.type === 'text' || part.type === 'reasoning') && !!part.text.trim();
};

export const groupInvestigationMessages = (
	messages: ConversationMessageSchema[],
	revisions: ConversationRevisionSchema[] = [],
): InvestigationConversationEntry[] => {
	const entries: InvestigationConversationEntry[] = [];
	for (const message of messages) {
		if (message.sender_type === 'system') continue;

		if (message.role === 'user') {
			entries.push({ type: 'message', id: message.id, messageId: message.id, message });
			continue;
		}

		let tasks: Extract<InvestigationConversationEntry, { type: 'tasks' }> | undefined;
		for (const part of message.content.parts) {
			if (part.type === 'todos') {
				// OpenCode can publish an empty intermediate state before the updated list arrives.
				if (!part.items.length && ['pending', 'running'].includes(part.status)) continue;

				if (tasks) tasks.part = part;
				else {
					tasks = { type: 'tasks', id: `${message.id}:todos`, messageId: message.id, part };
					entries.push(tasks);
				}
			} else if (part.type === 'tool') {
				if (
					['todowrite', 'todoread'].includes(part.name) &&
					['pending', 'running'].includes(part.status)
				) {
					continue;
				}

				if (['read', 'glob', 'grep', 'list'].includes(part.name)) {
					const previous = entries.at(-1);
					if (previous?.type === 'exploration' && previous.messageId === message.id)
						previous.parts.push(part);
					else
						entries.push({
							type: 'exploration',
							id: part.id,
							messageId: message.id,
							parts: [part],
						});
				} else entries.push({ type: 'tool', id: part.id, messageId: message.id, part });
			} else if (hasInvestigationText(part)) {
				entries.push({
					type: 'message',
					id: part.id,
					messageId: message.id,
					message: {
						...message,
						error: null,
						content: { ...message.content, parts: [part] },
					},
				});
			} else if (part.type === 'report') {
				const prompt = messages.find((current) => current.id === message.reply_to_message_id);
				if (prompt?.sender_type === 'user') continue;

				const revision = revisions.find((current) => current.id === part.revision_id);
				if (revision?.kind === 'report') {
					entries.push({
						type: 'report',
						id: part.id,
						messageId: message.id,
						revision,
					});
				}
			}
		}

		if (message.error) {
			entries.push({
				type: 'message',
				id: `${message.id}:error`,
				messageId: message.id,
				message: { ...message, content: { ...message.content, parts: [] } },
			});
		}
	}
	return entries;
};
