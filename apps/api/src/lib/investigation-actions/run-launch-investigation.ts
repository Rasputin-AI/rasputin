import { AI_WORK_BLOCK_MESSAGE, TABLES } from '~core/constants';
import { buildErrorGroupUrl, errorGroupHeadline, releaseNotOnGithubMessage } from '~core/lib';
import { logger } from '~core/logger';
import { db } from '~db';
import type { InvestigationTrigger } from '~db/schemas';
import { AlertMessages, Investigations, ProjectIntegrations } from '~db/services';
import env from '~env';
import {
	buildInvestigationDiscordComponents,
	buildInvestigationSlackBlocks,
	buildInvestigationStartedAlertContent,
	Discord,
	renderDiscordAlert,
	renderSlackAlert,
	Slack,
	slackSectionText,
} from '~integrations/server';
import { enqueueRunInvestigation } from '~queues';
import { ensureReleaseCommitOnGithub } from './ensure-release-commit-on-github';

type LaunchInvestigationResult =
	| { action: 'spawned'; investigationId: string; triggerReason: InvestigationTrigger }
	| { action: 'skipped'; reason: 'release_not_on_github'; release: string }
	| {
			action: 'skipped';
			reason:
				| 'not_found'
				| 'not_valid'
				| 'group_active'
				| 'insufficient_usage'
				| 'missing_deploy'
				| 'github_unavailable'
				| 'sandbox_unavailable';
	  };

type RunLaunchInvestigationResult = {
	result: LaunchInvestigationResult;
	message: string;
};

type LaunchAlertRow = {
	organization_id: string;
	project_id: string;
	headline: string | null;
	message: string | null;
	project_name: string;
};

const formatLaunchMessage = (result: LaunchInvestigationResult): string => {
	if (result.action === 'spawned') {
		return 'Investigation launched. Rasputin will reply here when it finishes.';
	}

	switch (result.reason) {
		case 'group_active':
			return 'An investigation is already running for this error.';
		case 'insufficient_usage':
			return AI_WORK_BLOCK_MESSAGE.insufficient_usage;
		case 'not_valid':
			return 'Only valid (non-noise) errors can be investigated.';
		case 'missing_deploy':
			return 'This error is missing deploy attribution, so it cannot be investigated yet.';
		case 'not_found':
			return 'Error not found.';
		case 'release_not_on_github':
			return releaseNotOnGithubMessage(result.release);
		case 'github_unavailable':
			return 'Could not verify this release on GitHub. Try again in a moment.';
		case 'sandbox_unavailable':
			return 'Sandbox investigations are not configured';
	}
};

const loadLaunchAlertRow = async (investigationId: string): Promise<LaunchAlertRow | undefined> => {
	return db
		.selectFrom(TABLES.Investigation)
		.innerJoin(TABLES.Project, 'project.id', 'investigations.project_id')
		.innerJoin(TABLES.ErrorGroup, 'error_groups.id', 'investigations.error_group_id')
		.select([
			'investigations.organization_id',
			'investigations.project_id',
			'error_groups.headline',
			'error_groups.message',
			'project.name as project_name',
		])
		.where('investigations.id', '=', investigationId)
		.executeTakeFirst();
};

const updateDiscordAlertAfterLaunch = async (
	errorGroupId: string,
	investigationId: string,
	triggerReason: InvestigationTrigger,
	row: LaunchAlertRow,
	contextId: string,
): Promise<void> => {
	const alert = await AlertMessages.getErrorAlert(errorGroupId, 'discord', contextId);
	if (!alert) return;

	const content = renderDiscordAlert(
		buildInvestigationStartedAlertContent({
			headline: errorGroupHeadline(row.headline, row.message ?? ''),
			projectName: row.project_name,
			projectId: row.project_id,
			triggerReason,
			hasGithub: true,
		}),
	);

	try {
		await Discord.editMessage(alert.channel_id, alert.message_id, {
			content,
			components: buildInvestigationDiscordComponents({
				investigationId,
				viewUrl: buildErrorGroupUrl(row.project_id, errorGroupId),
			}),
		});

		await AlertMessages.updateErrorAlertBody({
			errorGroupId,
			provider: 'discord',
			body: content,
			contextId,
		});
	} catch (error) {
		logger.error('Failed to update Discord alert after launching investigation', contextId, {
			investigationId,
			errorGroupId,
			error,
		});
	}
};

const updateSlackAlertAfterLaunch = async (
	errorGroupId: string,
	investigationId: string,
	triggerReason: InvestigationTrigger,
	row: LaunchAlertRow,
	contextId: string,
): Promise<void> => {
	const [alert, slack] = await Promise.all([
		AlertMessages.getErrorAlert(errorGroupId, 'slack', contextId),
		ProjectIntegrations.getSlackByProjectId(row.project_id, contextId),
	]);
	if (!alert || !slack?.slack_installation_id) return;

	const rendered = renderSlackAlert(
		buildInvestigationStartedAlertContent({
			headline: errorGroupHeadline(row.headline, row.message ?? ''),
			projectName: row.project_name,
			projectId: row.project_id,
			triggerReason,
			hasGithub: true,
		}),
	);

	try {
		await Slack.updateAlert({
			organizationId: row.organization_id,
			slackInstallationId: slack.slack_installation_id,
			channelId: alert.channel_id,
			messageId: alert.message_id,
			text: rendered.text,
			blocks: [
				...rendered.blocks,
				...buildInvestigationSlackBlocks({
					investigationId,
					viewUrl: buildErrorGroupUrl(row.project_id, errorGroupId),
				}),
			],
			contextId,
		});

		await AlertMessages.updateErrorAlertBody({
			errorGroupId,
			provider: 'slack',
			body: slackSectionText(rendered.blocks, rendered.text),
			contextId,
		});
	} catch (error) {
		logger.error('Failed to update Slack alert after launching investigation', contextId, {
			investigationId,
			errorGroupId,
			error,
		});
	}
};

export const runLaunchInvestigation = async (
	errorGroupId: string,
	contextId: string,
): Promise<RunLaunchInvestigationResult> => {
	if (!env.features.sandboxInvestigations) {
		const result: LaunchInvestigationResult = {
			action: 'skipped',
			reason: 'sandbox_unavailable',
		};

		return { result, message: formatLaunchMessage(result) };
	}

	const resolved = await Investigations.resolveLaunch(errorGroupId);
	if (resolved.action === 'skipped') {
		return { result: resolved, message: formatLaunchMessage(resolved) };
	}

	const commitCheck = await ensureReleaseCommitOnGithub(
		{
			organizationId: resolved.organizationId,
			projectId: resolved.projectId,
			deployId: resolved.deployId,
		},
		contextId,
	);

	if (commitCheck.action === 'skipped') {
		if (commitCheck.reason === 'release_not_on_github') {
			logger.info('Skipping investigation launch; release is not on GitHub', contextId, {
				errorGroupId,
				release: commitCheck.release,
			});
		}
		return { result: commitCheck, message: formatLaunchMessage(commitCheck) };
	}

	const routed = await Investigations.routeErrorGroup({
		organizationId: resolved.organizationId,
		projectId: resolved.projectId,
		errorGroupId: resolved.errorGroupId,
		triggerReason: resolved.triggerReason,
		deployId: resolved.deployId,
		contextId,
	});

	if (routed.action === 'skipped') {
		return { result: routed, message: formatLaunchMessage(routed) };
	}

	const result: LaunchInvestigationResult = {
		action: 'spawned',
		investigationId: routed.investigationId,
		triggerReason: resolved.triggerReason,
	};

	await enqueueRunInvestigation(result.investigationId);

	const row = await loadLaunchAlertRow(result.investigationId);
	if (row) {
		await Promise.all([
			updateDiscordAlertAfterLaunch(
				errorGroupId,
				result.investigationId,
				result.triggerReason,
				row,
				contextId,
			),
			updateSlackAlertAfterLaunch(
				errorGroupId,
				result.investigationId,
				result.triggerReason,
				row,
				contextId,
			),
		]);
	}

	return {
		result,
		message: formatLaunchMessage(result),
	};
};
