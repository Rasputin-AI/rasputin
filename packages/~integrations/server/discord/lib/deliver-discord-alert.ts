import type { APIActionRowComponent, APIButtonComponent } from 'discord-api-types/v10';
import { AlertMessages } from '~db/services';
import { sendMessage } from './send-message';

type DiscordMessageComponents = APIActionRowComponent<APIButtonComponent>[];

type PersistErrorAlert = {
	kind: 'error_alert';
	errorGroupId: string;
};

type PersistInvestigationResult = {
	kind: 'investigation_result';
	errorGroupId: string;
	investigationId: string;
	parentMessageId?: string | null;
};

export const deliverDiscordAlert = async (input: {
	organizationId: string;
	projectId: string;
	channelId: string;
	content: string;
	contextId: string;
	replyToMessageId?: string;
	components?: DiscordMessageComponents;
	persist?: PersistErrorAlert | PersistInvestigationResult;
}): Promise<string> => {
	const messageId = await sendMessage(input.channelId, input.content, input.contextId, {
		replyToMessageId: input.replyToMessageId,
		components: input.components,
	});

	if (input.persist?.kind === 'error_alert') {
		await AlertMessages.upsertErrorAlert({
			organizationId: input.organizationId,
			projectId: input.projectId,
			provider: 'discord',
			errorGroupId: input.persist.errorGroupId,
			channelId: input.channelId,
			messageId,
			body: input.content,
			contextId: input.contextId,
		});
	} else if (input.persist?.kind === 'investigation_result') {
		await AlertMessages.upsertInvestigationResult({
			organizationId: input.organizationId,
			projectId: input.projectId,
			provider: 'discord',
			errorGroupId: input.persist.errorGroupId,
			investigationId: input.persist.investigationId,
			channelId: input.channelId,
			messageId,
			parentMessageId: input.persist.parentMessageId ?? null,
			body: input.content,
			contextId: input.contextId,
		});
	}

	return messageId;
};
