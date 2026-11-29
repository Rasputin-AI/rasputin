import {
	type APIInteraction,
	InteractionResponseType,
	InteractionType,
	MessageFlags,
} from 'discord-api-types/v10';
import { Elysia } from 'elysia';
import { runLaunchInvestigation } from '@/lib/investigation-actions';
import { parseLaunchInvestigationCustomId } from '~core/constants';
import { logger } from '~core/logger';
import { Discord } from '~integrations/server';
import { verifyErrorGroupDiscordInteraction } from './lib';

const interactionResponse = (type: InteractionResponseType, content: string): Response =>
	Response.json({ type, data: { content, flags: MessageFlags.Ephemeral } });

const handleMessageComponent = async (
	interaction: Extract<APIInteraction, { type: InteractionType.MessageComponent }>,
	contextId: string,
): Promise<Response> => {
	const errorGroupId = parseLaunchInvestigationCustomId(interaction.data.custom_id);
	if (!errorGroupId) {
		return interactionResponse(InteractionResponseType.ChannelMessageWithSource, 'Unknown action.');
	}

	const verification = await verifyErrorGroupDiscordInteraction(
		interaction,
		errorGroupId,
		contextId,
	);
	if (verification.status !== 'verified') {
		return interactionResponse(
			InteractionResponseType.ChannelMessageWithSource,
			'Error not found.',
		);
	}

	const { message } = await runLaunchInvestigation(errorGroupId, contextId);
	return interactionResponse(InteractionResponseType.ChannelMessageWithSource, message);
};

export const postDiscordInteractionsHandler = new Elysia().post(
	'/interactions',
	async ({ request, set }) => {
		const signature = request.headers.get('X-Signature-Ed25519');
		const timestamp = request.headers.get('X-Signature-Timestamp');
		const rawBody = await request.text();

		if (
			!signature ||
			!timestamp ||
			!(await Discord.verifyInteractionRequest(rawBody, signature, timestamp))
		) {
			set.status = 401;
			return 'invalid request signature';
		}

		const interaction = JSON.parse(rawBody) as APIInteraction;
		if (interaction.type === InteractionType.Ping) {
			return Response.json({ type: InteractionResponseType.Pong });
		}

		if (interaction.type === InteractionType.MessageComponent) {
			return handleMessageComponent(interaction, logger.createContext());
		}

		return interactionResponse(
			InteractionResponseType.ChannelMessageWithSource,
			'Unsupported interaction.',
		);
	},
);
