import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { logger } from '~core/logger';
import { SlackInstallations } from '~db/services';
import env from '~env';
import { Slack } from '~integrations/server';
import { decryptSensitiveValue } from '~utils/crypto';

const reqDTO = t.Object({
	connectionId: t.String(),
});

const resDTO = t.Object({
	success: t.Boolean(),
});

const { guard, plugin } = userPlugin;
export const deleteSlackConnectionHandler = new Elysia().use(plugin).delete(
	'/connections/:connectionId',
	async ({ params, session, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) {
			return res.badRequest('No organization selected');
		}

		const connection = await SlackInstallations.getById(
			params.connectionId,
			organizationId,
			contextId,
		);

		if (!connection) {
			return res.notFound('Slack connection not found');
		}

		try {
			const pepper = await env.core.HASH_PEPPER;
			if (!pepper) throw new Error('Hash pepper is not set');

			await Slack.revokeBotToken(decryptSensitiveValue(connection.encrypted_bot_token, pepper));
		} catch (error) {
			logger.error('Failed to revoke Slack bot token', contextId, {
				connectionId: connection.id,
				error: error instanceof Error ? error.message : String(error),
			});
		}

		const deleted = await SlackInstallations.deleteById(connection.id, organizationId, contextId);

		if (!deleted) {
			return res.notFound('Slack connection not found');
		}

		return res.ok({ success: true });
	},
	{ ...guard, params: reqDTO, response: res(resDTO) },
);
