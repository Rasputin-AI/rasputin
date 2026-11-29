import { TABLES } from '~core/constants';
import { db } from '../../..';
import type { ConversationPart } from '../../../schemas';
import { Conversations } from '../../conversations-service';

const DEFAULT_LIMIT = 50;

const compactParts = (parts: ConversationPart[]) => {
	const textChunks: string[] = [];
	const tools: Array<{ name: string; title: string; kind: string; status: string }> = [];
	const todos: Array<{ content: string; status: string }> = [];
	const changedFiles: string[] = [];

	let hasReport = false;
	let hasFix = false;

	for (const part of parts) {
		switch (part.type) {
			case 'text':
				if (part.text.trim()) textChunks.push(part.text);
				break;
			case 'tool':
				tools.push({
					name: part.name,
					title: part.title,
					kind: part.kind,
					status: part.status,
				});
				break;
			case 'todos':
				for (const item of part.items) {
					todos.push({ content: item.content, status: item.status });
				}
				break;
			case 'diff':
				for (const file of part.files) changedFiles.push(file.path);
				break;
			case 'report':
				hasReport = true;
				break;
			case 'fix':
				hasFix = true;
				break;
			case 'reasoning':
			case 'unknown':
				break;
		}
	}

	return {
		text: textChunks.join('\n\n'),
		tools,
		todos,
		changedFiles,
		hasReport,
		hasFix,
	};
};

export const listInvestigationConversationForUser = async (input: {
	userId: string;
	investigationId: string;
	before?: string;
	limit?: number;
}) => {
	const row = await db
		.selectFrom(TABLES.Investigation)
		.select(['investigations.conversation_id as conversationId'])
		.where('investigations.id', '=', input.investigationId)
		.where(({ exists, selectFrom }) =>
			exists(
				selectFrom(TABLES.Member)
					.select('id')
					.whereRef('organizationId', '=', 'investigations.organization_id')
					.where('userId', '=', input.userId),
			),
		)
		.executeTakeFirst();

	if (!row) return { conversation: null };

	if (!row.conversationId) {
		return {
			conversation: {
				hasConversation: false,
				messages: [],
				nextBefore: null,
			},
		};
	}

	const history = await Conversations.loadHistory(
		row.conversationId,
		input.before,
		input.limit ?? DEFAULT_LIMIT,
	);

	return {
		conversation: {
			hasConversation: true,
			messages: history.messages.map((message) => ({
				id: message.id,
				role: message.role,
				senderType: message.sender_type,
				status: message.status,
				createdAt: message.created_at.toISOString(),
				error: message.error,
				...compactParts(message.content.parts),
			})),
			nextBefore: history.before,
		},
	};
};
