import { Elysia, t } from 'elysia';
import { redirectToWeb } from '@/lib';
import { userPlugin } from '@/plugins';
import { ROUTES } from '~core/constants';
import { logger } from '~core/logger';
import { API_ORIGIN } from '~core/origin';
import { Organizations, SlackInstallations } from '~db/services';
import env from '~env';
import { Slack } from '~integrations/server';
import { encryptSensitiveValue } from '~utils/crypto';

const reqDTO = t.Object({
	code: t.Optional(t.String()),
	error: t.Optional(t.String()),
	state: t.Optional(t.String()),
});

const { guard, plugin } = userPlugin;
export const slackCallbackHandler = new Elysia().use(plugin).get(
	'/callback',
	async ({ query, set, contextId }) => {
		let returnTo = ROUTES.web.dashboard.root;

		if (!env.features.slack) {
			redirectToWeb(set, returnTo, { slack: 'error', slack_error: 'Slack is not configured' });
			return;
		}

		if (!query.state) {
			redirectToWeb(set, returnTo, { slack: 'error', slack_error: 'Missing state' });
			return;
		}

		const state = Slack.parseSlackConnectState(query.state);
		if (!state) {
			redirectToWeb(set, returnTo, { slack: 'error', slack_error: 'Invalid or expired state' });
			return;
		}

		returnTo = state.returnTo;

		if (query.error) {
			redirectToWeb(set, returnTo, {
				slack: 'error',
				slack_error: 'Slack connection was cancelled or denied',
			});
			return;
		}

		const isMember = await Organizations.isOrganizationMember(
			state.organizationId,
			state.userId,
			contextId,
		);

		if (!isMember) {
			redirectToWeb(set, returnTo, {
				slack: 'error',
				slack_error: 'Not a member of this organization',
			});
			return;
		}

		if (!query.code) {
			redirectToWeb(set, returnTo, {
				slack: 'error',
				slack_error: 'Slack connection was cancelled or not completed',
			});
			return;
		}

		try {
			const access = await Slack.exchangeOAuthCode(query.code, `${API_ORIGIN}/slack/callback`);
			if (!access) {
				redirectToWeb(set, returnTo, {
					slack: 'error',
					slack_error: 'Could not complete Slack connection',
				});
				return;
			}

			const pepper = await env.core.HASH_PEPPER;
			if (!pepper) throw new Error('Hash pepper is not set');

			const encryptedBotToken = encryptSensitiveValue(access.botToken, pepper);
			await SlackInstallations.upsert({
				organizationId: state.organizationId,
				teamId: access.teamId,
				teamName: access.teamName,
				botUserId: access.botUserId,
				encryptedBotToken,
				contextId,
			});

			redirectToWeb(set, returnTo, { slack: 'connected' });
		} catch (caughtError) {
			logger.error('Failed to connect Slack workspace', contextId, {
				error: caughtError instanceof Error ? caughtError.message : String(caughtError),
				organizationId: state.organizationId,
			});
			redirectToWeb(set, returnTo, {
				slack: 'error',
				slack_error: 'Failed to connect Slack',
			});
		}
	},
	{ ...guard, query: reqDTO },
);
