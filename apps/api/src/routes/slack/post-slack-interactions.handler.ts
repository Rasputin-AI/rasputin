import { Elysia } from 'elysia';
import { parseLaunchInvestigationCustomId } from '~core/constants';
import { logger } from '~core/logger';
import { handleSlackLaunchButton } from './lib/handle-slack-launch-button';
import { parseSlackInteraction } from './lib/parse-slack-interaction';
import { readVerifiedSlackBody } from './lib/read-verified-slack-body';
import { slackEphemeralResponse } from './lib/respond-to-slack-interaction';
import { verifyErrorGroupSlackInteraction } from './lib/verify-error-group-slack-interaction';

export const postSlackInteractionsHandler = new Elysia().post(
	'/interactions',
	async ({ request, set }) => {
		const verified = await readVerifiedSlackBody(request);
		if (!verified.ok) {
			set.status = 401;
			return 'invalid request signature';
		}

		const parsed = parseSlackInteraction(verified.rawBody);
		if (parsed.status === 'missing_payload') {
			set.status = 400;
			return 'missing payload';
		}
		if (parsed.status === 'invalid_payload') {
			set.status = 400;
			return 'invalid payload';
		}
		if (parsed.status === 'ignored') {
			return new Response(null, { status: 200 });
		}

		const { action } = parsed;

		const contextId = logger.createContext();
		const launchErrorGroupId = parseLaunchInvestigationCustomId(action.actionId);

		if (launchErrorGroupId) {
			const verification = await verifyErrorGroupSlackInteraction(
				action,
				launchErrorGroupId,
				contextId,
			);
			if (verification.status !== 'verified') {
				return slackEphemeralResponse('Error not found.');
			}

			void handleSlackLaunchButton(action, launchErrorGroupId, contextId);
			return slackEphemeralResponse('Launching investigation…');
		}

		return new Response(null, { status: 200 });
	},
);
