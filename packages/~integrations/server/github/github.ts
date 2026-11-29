import type { Octokit } from '@octokit/rest';
import { compareCommits } from './lib/compare-commits';
import { getFileAtRef } from './lib/get-file-at-ref';
import { getGithubInstallUrl } from './lib/get-github-install-url';
import { getInstallationOctokit } from './lib/get-github-octokit';
import { getInstallationAccount } from './lib/get-installation-account';
import { getInstallationToken } from './lib/get-installation-token';
import { getRepositoryTreeAtRef } from './lib/get-repository-tree-at-ref';
import { createGithubConnectState, parseGithubConnectState } from './lib/github-connect-state';
import { hasCommit } from './lib/has-commit';
import { initGithub } from './lib/init-github';
import { listInstallationRepos } from './lib/list-installation-repos';
import { publishFixPr } from './lib/publish-fix-pr';
import { resolveManifestSources, resolveRepositorySource } from './lib/resolve-manifest-sources';
import { verifyWebhookSignature } from './lib/verify-webhook-signature';

export class Github {
	constructor(readonly octokit: Octokit) {}

	static init = initGithub;
	static forInstallation = (installationId: number) =>
		new Github(getInstallationOctokit(installationId));
	static createGithubConnectState = createGithubConnectState;
	static parseGithubConnectState = parseGithubConnectState;
	static getGithubInstallUrl = getGithubInstallUrl;
	static verifyWebhookSignature = verifyWebhookSignature;
	static listInstallationRepos = listInstallationRepos;
	static getInstallationAccount = getInstallationAccount;
	static getInstallationToken = getInstallationToken;
	static resolveManifestSources = resolveManifestSources;
	static resolveRepositorySource = resolveRepositorySource;

	compareCommits = compareCommits;
	getFileAtRef = getFileAtRef;
	getRepositoryTreeAtRef = getRepositoryTreeAtRef;
	hasCommit = hasCommit;
	publishFixPr = publishFixPr;
}

await Github.init();
