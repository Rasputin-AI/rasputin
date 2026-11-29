import { ROUTES } from '~core/constants';
import { buildGithubCommitUrl } from '~core/lib';
import { WEB_ORIGIN } from '~core/origin/client-origin';
import type { InvestigationTrigger } from '~db/schemas';

export type AlertContent = {
	title: string;
	projectName: string;
	body: string;
};

type AlertBase = {
	headline: string;
	projectName: string;
};

const investigatingBody =
	"Rasputin is investigating this error. We'll reply here when it's complete.";

const launchInvestigationBody =
	'Click **Launch investigation** if you want Rasputin to dig into the cause.';

const getMissingGithubBody = (projectId: string) => {
	const url = `${WEB_ORIGIN}${ROUTES.web.dashboard.projectIntegrations(projectId)}`;

	return [
		"We can't investigate the cause of this error because this project isn't connected to GitHub.",
		`If you'd like to configure this project with GitHub, do so in your projects integrations page [here](${url}).`,
	].join('\n\n');
};

const titleForTrigger = (triggerReason: InvestigationTrigger, headline: string): string => {
	switch (triggerReason) {
		case 'new_fingerprint':
			return `🚨 New error: ${headline}`;
		case 'regression':
			return `🚨 Error has returned: ${headline}`;
	}
};

const formatSuspectedCommitLine = (release: string, repoFullName: string | null): string | null => {
	const url = buildGithubCommitUrl(repoFullName, release);
	if (!url) return null;
	return `The commit we think caused this: [${release.trim().slice(0, 7)}](${url})`;
};

export const buildErrorAlertContent = (
	ctx: AlertBase & {
		projectId: string;
		triggerReason: InvestigationTrigger;
		hasGithub: boolean;
		canLaunch: boolean;
	},
): AlertContent => ({
	title: titleForTrigger(ctx.triggerReason, ctx.headline),
	projectName: ctx.projectName,
	body: ctx.hasGithub
		? ctx.canLaunch
			? launchInvestigationBody
			: 'Inspect this error in Rasputin.'
		: getMissingGithubBody(ctx.projectId),
});

export const buildInvestigationStartedAlertContent = (
	ctx: AlertBase & {
		projectId: string;
		triggerReason: InvestigationTrigger;
		hasGithub: boolean;
	},
): AlertContent => ({
	title: titleForTrigger(ctx.triggerReason, ctx.headline),
	projectName: ctx.projectName,
	body: ctx.hasGithub ? investigatingBody : getMissingGithubBody(ctx.projectId),
});

export const buildInvestigationCompletedAlertContent = (ctx: {
	projectName: string;
	summary: string;
	proposedFixDirection: string | null;
	suspectedDeployRelease: string | null;
	repoFullName: string | null;
}): AlertContent => {
	const proposedFix = ctx.proposedFixDirection?.trim() || null;
	const title = '🔍 Investigation complete';

	const sections = [`**What went wrong**\n${ctx.summary.trim()}`];
	if (proposedFix) sections.push(`**What to do**\n${proposedFix}`);

	const commitLine = formatSuspectedCommitLine(ctx.suspectedDeployRelease ?? '', ctx.repoFullName);
	if (commitLine) sections.push(commitLine);

	return {
		title,
		projectName: ctx.projectName,
		body: sections.join('\n\n'),
	};
};

export const buildFailedInvestigationAlertContent = (ctx: AlertBase): AlertContent => ({
	title: `⚠️ Investigation failed: ${ctx.headline}`,
	projectName: ctx.projectName,
	body: "We tried to investigate this error automatically, but we couldn't find the cause. You can open it in Rasputin to continue from the details we captured.",
});
