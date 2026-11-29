import type { InvestigationSessionEvent } from '~core/data-types';
import { isRecord } from '~utils/is-record';
import { normalizePart } from './normalize-part';
import type { OpenCodeEvent } from './types';

// Native IDs identify the streamed parts; the reply ID belongs to Rasputin.
export const projectEvent = (
	event: OpenCodeEvent,
	replyId: string,
	assistantIds: Set<string>,
): InvestigationSessionEvent | null => {
	const { type, properties } = event;

	const info = properties.info;
	if (
		type === 'message.updated' &&
		isRecord(info) &&
		info.role === 'assistant' &&
		typeof info.id === 'string'
	) {
		assistantIds.add(info.id);
		return null;
	}

	const nativePart = properties.part;
	const messageId = isRecord(nativePart) ? nativePart.messageID : properties.messageID;
	const partId = isRecord(nativePart) ? nativePart.id : properties.partID;

	if (typeof messageId !== 'string' || !assistantIds.has(messageId) || typeof partId !== 'string') {
		return null;
	}

	if (type === 'message.part.updated' && isRecord(nativePart)) {
		const part = normalizePart(nativePart, messageId, 0);
		if (part) {
			return { type: 'message.part.updated', properties: { messageId: replyId, part } };
		}

		const partType = nativePart.type;
		if (
			(partType === 'text' || partType === 'reasoning') &&
			nativePart.ignored !== true &&
			nativePart.text === ''
		) {
			return {
				type: 'message.part.updated',
				properties: {
					messageId: replyId,
					part: {
						id: partId,
						type: partType,
						text: '',
						source: { message_id: messageId, part_id: partId },
					},
				},
			};
		}

		return { type: 'message.part.removed', properties: { messageId: replyId, partId } };
	}

	if (type === 'message.part.removed') return { type, properties: { messageId: replyId, partId } };

	if (
		type === 'message.part.delta' &&
		properties.field === 'text' &&
		typeof properties.delta === 'string'
	) {
		return {
			type: 'message.text.delta',
			properties: { messageId: replyId, partId, delta: properties.delta },
		};
	}

	return null;
};
