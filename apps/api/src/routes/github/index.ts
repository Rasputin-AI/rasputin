import { Elysia } from 'elysia';
import { getGithubInstallUrlHandler } from './get-github-install-url.handler';
import { getGithubReposHandler } from './get-github-repos.handler';
import { getGithubStatusHandler } from './get-github-status.handler';
import { githubCallbackHandler } from './github-callback.handler';
import { postGithubWebhookHandler } from './post-github-webhook.handler';

export const githubRoute = new Elysia().group('/github', (group) =>
	group
		.use(getGithubStatusHandler)
		.use(getGithubInstallUrlHandler)
		.use(getGithubReposHandler)
		.use(githubCallbackHandler)
		.use(postGithubWebhookHandler),
);
