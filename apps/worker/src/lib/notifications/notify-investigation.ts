import { TABLES } from '~core/constants';
import { buildErrorGroupUrl, errorGroupHeadline } from '~core/lib';
import { logger } from '~core/logger';
import { db } from '~db';
import type {
	DiscordIntegrationConfig,
	GithubIntegrationConfig,
	InvestigationTrigger,
	SlackIntegrationConfig,
} from '~db/schemas';
import { AlertMessages, Conversations, ProjectIntegrations } from '~db/services';
import env from '~env';
import {
	buildErrorAlertContent,
	buildErrorAlertDiscordComponents,
	buildErrorAlertSlackBlocks,
	buildFailedInvestigationAlertContent,
	buildInvestigationCompletedAlertContent,
	buildInvestigationDiscordComponents,
	buildInvestigationSlackBlocks,
	deliverDiscordAlert,
	renderDiscordAlert,
	renderSlackAlert,
	Slack,
} from '~integrations/server';
import { hasProductionOccurrence } from '../detection/has-production-occurrence';

const githubRepoFullName = async (projectId: string, contextId: string): Promise<string | null> => {
	const github = await ProjectIntegrations.getGithubByProjectId(projectId, contextId);
	if (!github) return null;

	const config = github.config as GithubIntegrationConfig;
	return config.repo_full_name;
};

export const notifyErrorAlert = async (
	input: {
		organizationId: string;
		projectId: string;
		errorGroupId: string;
		triggerReason: InvestigationTrigger;
	},
	contextId: string,
): Promise<boolean> => {
	const [discord, slack, github, project, group] = await Promise.all([
		ProjectIntegrations.getDiscordByProjectId(input.projectId, contextId),
		ProjectIntegrations.getSlackByProjectId(input.projectId, contextId),
		ProjectIntegrations.getGithubByProjectId(input.projectId, contextId),
		db
			.selectFrom(TABLES.Project)
			.select('name')
			.where('id', '=', input.projectId)
			.executeTakeFirst(),
		db
			.selectFrom(TABLES.ErrorGroup)
			.select(['headline', 'message', 'error_alerted_at', 'regressed_at', 'classification'])
			.where('id', '=', input.errorGroupId)
			.executeTakeFirst(),
	]);

	if ((!discord && !slack) || !project || !group) return false;
	if (group.classification === 'noise') return false;

	const productionSince = input.triggerReason === 'regression' ? group.regressed_at : null;
	if (!(await hasProductionOccurrence(input.errorGroupId, productionSince))) return false;

	const alreadyAlertedForThisEvent =
		group.error_alerted_at &&
		(input.triggerReason === 'new_fingerprint' ||
			!group.regressed_at ||
			group.error_alerted_at >= group.regressed_at);
	if (alreadyAlertedForThisEvent) return false;

	const hasGithub = Boolean(github);
	const canLaunch = hasGithub && env.features.sandboxInvestigations;

	const alert = buildErrorAlertContent({
		headline: errorGroupHeadline(group.headline, group.message),
		projectName: project.name,
		projectId: input.projectId,
		triggerReason: input.triggerReason,
		hasGithub,
		canLaunch,
	});

	const viewUrl = buildErrorGroupUrl(input.projectId, input.errorGroupId);

	let anySucceeded = false;
	if (discord) {
		const config = discord.config as DiscordIntegrationConfig;
		const content = renderDiscordAlert(alert);

		try {
			await deliverDiscordAlert({
				organizationId: input.organizationId,
				projectId: input.projectId,
				channelId: config.channel_id,
				content,
				contextId,
				components: buildErrorAlertDiscordComponents({
					errorGroupId: input.errorGroupId,
					viewUrl,
					includeLaunch: canLaunch,
				}),
				persist: { kind: 'error_alert', errorGroupId: input.errorGroupId },
			});
			anySucceeded = true;
		} catch (error) {
			logger.error('Failed to send error Discord alert', contextId, {
				...input,
				error,
			});
		}
	}

	if (slack?.slack_installation_id) {
		const config = slack.config as SlackIntegrationConfig;
		const rendered = renderSlackAlert(alert);

		try {
			const sent = await Slack.sendAlert({
				organizationId: input.organizationId,
				projectId: input.projectId,
				slackInstallationId: slack.slack_installation_id,
				channelId: config.channel_id,
				text: rendered.text,
				blocks: [
					...rendered.blocks,
					...buildErrorAlertSlackBlocks({
						errorGroupId: input.errorGroupId,
						viewUrl,
						includeLaunch: canLaunch,
					}),
				],
				contextId,
				persist: { kind: 'error_alert', errorGroupId: input.errorGroupId },
			});
			if (sent) anySucceeded = true;
		} catch (error) {
			logger.error('Failed to send error Slack alert', contextId, {
				...input,
				error,
			});
		}
	}

	if (!anySucceeded) return false;

	const now = new Date();
	await db
		.updateTable(TABLES.ErrorGroup)
		.set({
			error_alerted_at: now,
			updated_at: now,
		})
		.where('id', '=', input.errorGroupId)
		.execute();

	return true;
};

export const notifyInvestigationFailed = async (
	investigationId: string,
	contextId: string,
): Promise<void> => {
	logger.debug('Notifying of investigation being failed', contextId, { investigationId });

	const row = await db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.Project, 'project.id', 'investigations.project_id')
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.select([
			'investigations.project_id',
			'investigations.organization_id',
			'investigations.error_group_id',
			'error_groups.headline',
			'error_groups.message',
			'project.name as project_name',
		])
		.where('investigations.id', '=', investigationId)
		.where('error_groups.classification', 'is distinct from', 'noise')
		.executeTakeFirst();

	logger.debug('Loaded investigation row', contextId, { investigationId, row });

	if (!row) return;

	const [discord, slack, existingDiscord, existingSlack] = await Promise.all([
		ProjectIntegrations.getDiscordByProjectId(row.project_id, investigationId),
		ProjectIntegrations.getSlackByProjectId(row.project_id, investigationId),
		AlertMessages.getInvestigationResult(investigationId, 'discord', contextId),
		AlertMessages.getInvestigationResult(investigationId, 'slack', contextId),
	]);
	if (!discord && !slack) return;

	const alert = buildFailedInvestigationAlertContent({
		headline: errorGroupHeadline(row.headline, row.message ?? ''),
		projectName: row.project_name,
	});

	const failures: unknown[] = [];

	let anySucceeded = Boolean(existingDiscord || existingSlack);
	if (discord && !existingDiscord) {
		const parent = await AlertMessages.getErrorAlert(row.error_group_id, 'discord', contextId);
		const config = discord.config as DiscordIntegrationConfig;
		const content = renderDiscordAlert(alert);

		try {
			await deliverDiscordAlert({
				organizationId: row.organization_id,
				projectId: row.project_id,
				channelId: config.channel_id,
				content,
				contextId,
				replyToMessageId: parent?.message_id,
				components: buildInvestigationDiscordComponents({ investigationId }),
				persist: {
					kind: 'investigation_result',
					errorGroupId: row.error_group_id,
					investigationId,
					parentMessageId: parent?.message_id ?? null,
				},
			});
			anySucceeded = true;
		} catch (error) {
			failures.push(error);
			logger.error('Failed to send failed-investigation Discord notification', contextId, {
				projectId: row.project_id,
				error,
			});
		}
	}

	if (slack?.slack_installation_id && !existingSlack) {
		const parent = await AlertMessages.getErrorAlert(row.error_group_id, 'slack', contextId);
		const config = slack.config as SlackIntegrationConfig;
		const rendered = renderSlackAlert(alert);

		try {
			const sent = await Slack.sendAlert({
				organizationId: row.organization_id,
				projectId: row.project_id,
				slackInstallationId: slack.slack_installation_id,
				channelId: config.channel_id,
				text: rendered.text,
				blocks: [...rendered.blocks, ...buildInvestigationSlackBlocks({ investigationId })],
				threadTs: parent?.message_id,
				contextId,
				persist: {
					kind: 'investigation_result',
					errorGroupId: row.error_group_id,
					investigationId,
					parentMessageId: parent?.message_id ?? null,
				},
			});
			if (!sent) throw new Error('Slack did not confirm delivering the investigation result');
			anySucceeded = true;
		} catch (error) {
			failures.push(error);
			logger.error('Failed to send failed-investigation Slack notification', contextId, {
				projectId: row.project_id,
				error,
			});
		}
	}

	if (failures.length) {
		throw new AggregateError(failures, 'Investigation notification delivery failed');
	}

	if (!anySucceeded) return;

	await db
		.updateTable(TABLES.Investigation)
		.set({
			notified_at: new Date(),
		})
		.where('id', '=', investigationId)
		.execute();
};

export const notifyInvestigationCompleted = async (
	investigationId: string,
	contextId: string,
): Promise<void> => {
	logger.debug('Notifying of investigation being completed', contextId, { investigationId });

	const row = await db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.Project, 'project.id', 'investigations.project_id')
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.select([
			'investigations.project_id',
			'investigations.organization_id',
			'investigations.error_group_id',
			'investigations.confidence',
			'investigations.conversation_id',
			'project.name as project_name',
		])
		.where('investigations.id', '=', investigationId)
		.where('error_groups.classification', 'is distinct from', 'noise')
		.executeTakeFirst();

	logger.debug('Loaded investigation row', contextId, { investigationId, row });

	if (!row?.confidence) return;

	const revisions = row.conversation_id
		? await Conversations.loadRevisions(row.conversation_id)
		: null;

	const result = revisions?.report?.content.report;
	if (!result) return;

	const [discord, slack, existingDiscord, existingSlack] = await Promise.all([
		ProjectIntegrations.getDiscordByProjectId(row.project_id, investigationId),
		ProjectIntegrations.getSlackByProjectId(row.project_id, investigationId),
		AlertMessages.getInvestigationResult(investigationId, 'discord', contextId),
		AlertMessages.getInvestigationResult(investigationId, 'slack', contextId),
	]);
	if (!discord && !slack) return;

	const alert = buildInvestigationCompletedAlertContent({
		projectName: row.project_name,
		summary: result.diagnosis.summary,
		proposedFixDirection: result.remediation.summary,
		suspectedDeployRelease: result.diagnosis.origin,
		repoFullName: await githubRepoFullName(row.project_id, investigationId),
	});

	const investigationButtons = {
		investigationId,
	};

	const failures: unknown[] = [];

	let anySucceeded = Boolean(existingDiscord || existingSlack);
	if (discord && !existingDiscord) {
		const parent = await AlertMessages.getErrorAlert(row.error_group_id, 'discord', contextId);
		const config = discord.config as DiscordIntegrationConfig;
		const content = renderDiscordAlert(alert);

		try {
			await deliverDiscordAlert({
				organizationId: row.organization_id,
				projectId: row.project_id,
				channelId: config.channel_id,
				content,
				contextId,
				replyToMessageId: parent?.message_id,
				components: buildInvestigationDiscordComponents(investigationButtons),
				persist: {
					kind: 'investigation_result',
					errorGroupId: row.error_group_id,
					investigationId,
					parentMessageId: parent?.message_id ?? null,
				},
			});
			anySucceeded = true;
		} catch (error) {
			failures.push(error);
			logger.error('Failed to send completed-investigation Discord notification', contextId, {
				projectId: row.project_id,
				error,
			});
		}
	}

	if (slack?.slack_installation_id && !existingSlack) {
		const parent = await AlertMessages.getErrorAlert(row.error_group_id, 'slack', contextId);
		const config = slack.config as SlackIntegrationConfig;
		const rendered = renderSlackAlert(alert);

		try {
			const sent = await Slack.sendAlert({
				organizationId: row.organization_id,
				projectId: row.project_id,
				slackInstallationId: slack.slack_installation_id,
				channelId: config.channel_id,
				text: rendered.text,
				blocks: [...rendered.blocks, ...buildInvestigationSlackBlocks(investigationButtons)],
				threadTs: parent?.message_id,
				contextId,
				persist: {
					kind: 'investigation_result',
					errorGroupId: row.error_group_id,
					investigationId,
					parentMessageId: parent?.message_id ?? null,
				},
			});
			if (!sent) throw new Error('Slack did not confirm delivering the investigation result');
			anySucceeded = true;
		} catch (error) {
			failures.push(error);
			logger.error('Failed to send completed-investigation Slack notification', contextId, {
				projectId: row.project_id,
				error,
			});
		}
	}

	if (failures.length) {
		throw new AggregateError(failures, 'Investigation notification delivery failed');
	}

	if (!anySucceeded) return;

	await db
		.updateTable(TABLES.Investigation)
		.set({
			notified_at: new Date(),
		})
		.where('id', '=', investigationId)
		.execute();
};
