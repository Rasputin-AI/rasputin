import { CONVERSATION_CONTENT_VERSION } from '~core/constants';
import type { ConversationSender } from '~core/data-types';
import type { ConversationMessageSchema } from '~db/schemas';
import { isRecord } from '~utils/is-record';
import { normalizePart } from './normalize-part';
import type { OpenCodeMessage } from './types';

type NormalizedOpenCodeMessage = Pick<
	ConversationMessageSchema,
	| 'role'
	| 'sender_type'
	| 'sender_user_id'
	| 'sender_agent_key'
	| 'status'
	| 'content'
	| 'source_message_ids'
	| 'model_id'
	| 'error'
	| 'created_at'
	| 'started_at'
	| 'completed_at'
>;

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export const normalizeMessage = (
	{ info, parts }: OpenCodeMessage,
	sender: ConversationSender,
): NormalizedOpenCodeMessage => {
	const model = isRecord(info.model) ? info.model : {};
	const createdAt = new Date(info.time.created);
	const completedAt = info.time.completed === undefined ? null : new Date(info.time.completed);
	const contentParts = parts.flatMap((part, index) => {
		const normalized = normalizePart(part, info.id, index);
		return normalized ? [normalized] : [];
	});

	return {
		role: info.role,
		sender_type: sender.type,
		sender_user_id: sender.type === 'user' ? sender.user_id : null,
		sender_agent_key: sender.type === 'agent' ? sender.agent_key : null,
		// A native message can finish before the whole turn; the collector owns reply status.
		status: info.error ? 'failed' : info.role === 'user' || completedAt ? 'completed' : 'running',
		content: { version: CONVERSATION_CONTENT_VERSION, parts: contentParts },
		source_message_ids: [info.id],
		model_id: text(info.modelID) ?? text(model.modelID),
		error: info.error ? { name: info.error.name, message: info.error.data?.message ?? null } : null,
		created_at: createdAt,
		started_at: info.role === 'assistant' ? createdAt : null,
		completed_at: completedAt,
	};
};
