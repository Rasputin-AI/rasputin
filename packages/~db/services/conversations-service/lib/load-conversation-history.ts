import { TABLES } from '~core/constants';
import { db } from '../../..';
import { conversationMessageSchema, conversationRevisionSchema } from '../../../schemas';

export const loadConversationHistory = async (
	conversationId: string,
	before?: string,
	limit = 50,
) => {
	let query = db
		.selectFrom(TABLES.ConversationMessage)
		.selectAll()
		.where('conversation_id', '=', conversationId)
		.orderBy('position', 'desc')
		.limit(limit + 1);

	if (before) query = query.where('position', '<', before);

	const rows = await query.execute();

	const messages = rows
		.slice(0, limit)
		.reverse()
		.map((row) => conversationMessageSchema.parse(row));

	const revisionIds = messages.flatMap((message) =>
		message.content.parts.flatMap((part) => {
			if (part.type === 'fix') return [part.revision_id];
			if (part.type === 'report')
				return [part.revision_id, ...(part.fix_revision_id ? [part.fix_revision_id] : [])];
			return [];
		}),
	);

	const revisions = revisionIds.length
		? await db
				.selectFrom(TABLES.ConversationRevision)
				.selectAll()
				.where('conversation_id', '=', conversationId)
				.where('id', 'in', revisionIds)
				.execute()
		: [];

	return {
		messages,
		revisions: revisions.map((row) => conversationRevisionSchema.parse(row)),
		before: rows.length > limit ? (messages[0]?.position ?? null) : null,
	};
};

export const loadConversationRevisions = async (conversationId: string) => {
	const rows = await db
		.selectFrom(TABLES.ConversationRevision)
		.selectAll()
		.where('conversation_id', '=', conversationId)
		.distinctOn('kind')
		.orderBy('kind')
		.orderBy('position', 'desc')
		.execute();

	const revisions = rows.map((row) => conversationRevisionSchema.parse(row));

	return {
		report: revisions.find((row) => row.kind === 'report') ?? null,
		fix: revisions.find((row) => row.kind === 'fix') ?? null,
	};
};

export const loadConversationFixRevision = async (conversationId: string, revisionId?: string) => {
	let query = db
		.selectFrom(TABLES.ConversationRevision)
		.selectAll()
		.where('conversation_id', '=', conversationId)
		.where('kind', '=', 'fix')
		.orderBy('position', 'desc');

	if (revisionId) query = query.where('id', '=', revisionId);
	const row = await query.executeTakeFirst();
	if (!row) return null;

	const revision = conversationRevisionSchema.parse(row);
	return revision.kind === 'fix' ? revision : null;
};
