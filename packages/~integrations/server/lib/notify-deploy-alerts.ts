import { logger } from '~core/logger';
import type { DiscordIntegrationConfig, SlackIntegrationConfig } from '~db/schemas';
import { ProjectIntegrations } from '~db/services';
import { deliverDiscordAlert } from '../discord/lib/deliver-discord-alert';
import { Github } from '../github/github';
import { toSlackMrkdwn } from '../slack/lib/to-slack-mrkdwn';
import { Slack } from '../slack/slack';
import { formatDeployDetectedContent } from './format-deploy-detected-content';

const sendDeployAlert = async (input: {
	organizationId: string;
	projectId: string;
	content: string;
	contextId: string;
}): Promise<{ attempted: number; succeeded: number }> => {
	const [discord, slack] = await Promise.all([
		ProjectIntegrations.getDiscordByProjectId(input.projectId, input.contextId),
		ProjectIntegrations.getSlackByProjectId(input.projectId, input.contextId),
	]);

	let attempted = 0;
	let succeeded = 0;

	if (discord) {
		attempted += 1;
		const config = discord.config as DiscordIntegrationConfig;
		try {
			await deliverDiscordAlert({
				organizationId: input.organizationId,
				projectId: input.projectId,
				channelId: config.channel_id,
				content: input.content,
				contextId: input.contextId,
			});
			succeeded += 1;
		} catch (error) {
			logger.error('Failed to send deployment Discord notification', input.contextId, {
				projectId: input.projectId,
				error,
			});
		}
	}

	if (slack?.slack_installation_id) {
		attempted += 1;
		const config = slack.config as SlackIntegrationConfig;
		try {
			await Slack.sendAlert({
				organizationId: input.organizationId,
				projectId: input.projectId,
				slackInstallationId: slack.slack_installation_id,
				channelId: config.channel_id,
				text: toSlackMrkdwn(input.content),
				contextId: input.contextId,
			});
			succeeded += 1;
		} catch (error) {
			logger.error('Failed to send deployment Slack notification', input.contextId, {
				projectId: input.projectId,
				error,
			});
		}
	}

	return { attempted, succeeded };
};

const requireDelivered = (result: { attempted: number; succeeded: number }) => {
	if (result.attempted > 0 && result.succeeded === 0) {
		throw new Error('Failed to send deployment notification');
	}
};

const commitExistsOnGithub = async (
	github: { installationId: number; repoFullName: string },
	release: string,
): Promise<boolean | null> => {
	try {
		const client = Github.forInstallation(github.installationId);
		const lookup = await client.hasCommit(github.repoFullName, release);
		if ('error' in lookup) return null;
		return lookup.exists;
	} catch {
		return null;
	}
};

export const notifyDeployDetected = async (input: {
	organizationId: string;
	projectId: string;
	release: string;
	contextId: string;
}): Promise<void> => {
	const github = await ProjectIntegrations.getGithubWriteContext(
		input.projectId,
		input.organizationId,
		input.contextId,
	);

	const commitOnGithub = github ? await commitExistsOnGithub(github, input.release) : null;

	if (commitOnGithub === false) {
		logger.info('Deploy release is not on GitHub', input.contextId, {
			projectId: input.projectId,
			release: input.release,
		});
	}

	requireDelivered(
		await sendDeployAlert({
			...input,
			content: formatDeployDetectedContent(
				input.release,
				github?.repoFullName ?? null,
				commitOnGithub,
			),
		}),
	);
};

export const notifyMissingDeployRelease = async (input: {
	organizationId: string;
	projectId: string;
	contextId: string;
}): Promise<void> => {
	await sendDeployAlert({
		...input,
		content:
			'⚠️ **Release is missing**\n\nRasputin cannot capture errors without the `release` field. Set it to the Git commit SHA for this deployment.',
	});
};
