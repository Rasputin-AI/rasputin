import { Elysia } from 'elysia';
import { logger } from '~core/logger';
import { GithubInstallations } from '~db/services';
import env from '~env';
import { Github } from '~integrations/server';

type InstallationWebhookPayload = {
	action?: string;
	installation?: { id?: number };
};

const handleInstallationDeleted = async (
	payload: InstallationWebhookPayload,
	contextId: string,
): Promise<void> => {
	const installationId = payload.installation?.id;
	if (typeof installationId !== 'number') {
		logger.warning('Ignoring installation deleted webhook with missing installation ID', contextId);
		return;
	}
	const deleted = await GithubInstallations.deleteByInstallationId(installationId, contextId);
	if (deleted) {
		logger.info('GitHub app uninstall detected via webhook', contextId, { installationId });
		return;
	}
	logger.debug('No Github installation matched uninstall webhook', contextId, { installationId });
};

export const postGithubWebhookHandler = new Elysia().post('/webhook', async ({ request, set }) => {
	const rawBody = await request.text();
	const signature = request.headers.get('X-Hub-Signature-256');
	const event = request.headers.get('X-GitHub-Event');
	const secret = await env.github.GITHUB_WEBHOOK_SECRET;
	if (!secret || !Github.verifyWebhookSignature(rawBody, signature, secret)) {
		set.status = 401;
		return 'invalid request signature';
	}

	if (event === 'installation') {
		const payload = JSON.parse(rawBody) as InstallationWebhookPayload;
		if (payload.action === 'deleted') {
			await handleInstallationDeleted(payload, logger.createContext());
		}
	}
	return { ok: true };
});
