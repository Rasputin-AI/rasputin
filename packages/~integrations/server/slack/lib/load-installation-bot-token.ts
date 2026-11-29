import { logger } from '~core/logger';
import { SlackInstallations } from '~db/services';
import env from '~env';
import { decryptSensitiveValue } from '~utils/crypto';

export const loadInstallationBotToken = async (input: {
	organizationId: string;
	slackInstallationId: string;
	contextId: string;
}): Promise<string | null> => {
	const installation = await SlackInstallations.getById(
		input.slackInstallationId,
		input.organizationId,
		input.contextId,
	);

	if (!installation) {
		logger.error('Slack installation not found for alert', input.contextId, {
			organizationId: input.organizationId,
			slackInstallationId: input.slackInstallationId,
		});
		return null;
	}

	const pepper = env.core.HASH_PEPPER;
	if (!pepper) {
		logger.error('Hash pepper is not set', input.contextId, {
			slackInstallationId: input.slackInstallationId,
		});
		return null;
	}

	try {
		return decryptSensitiveValue(installation.encrypted_bot_token, pepper);
	} catch (error) {
		logger.error('Failed to decrypt Slack bot token', input.contextId, {
			slackInstallationId: input.slackInstallationId,
			error: error instanceof Error ? error.message : String(error),
		});
		return null;
	}
};
