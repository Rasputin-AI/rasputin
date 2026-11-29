import { createAppAuth } from '@octokit/auth-app';
import { Octokit } from '@octokit/rest';
import { getGithubAppCredentials } from './init-github';

export const getAppOctokit = () => {
	const { appId, privateKey } = getGithubAppCredentials();
	return new Octokit({
		authStrategy: createAppAuth,
		auth: { appId, privateKey },
	});
};

export const getInstallationOctokit = (installationId: number) => {
	const { appId, privateKey } = getGithubAppCredentials();
	return new Octokit({
		authStrategy: createAppAuth,
		auth: { appId, privateKey, installationId },
	});
};
