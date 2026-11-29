import { deleteDiscordByProjectId } from './lib/delete-discord-by-project-id';
import { deleteGithubByProjectId } from './lib/delete-github-by-project-id';
import { deleteSlackByProjectId } from './lib/delete-slack-by-project-id';
import { getDiscordByProjectId } from './lib/get-discord-by-project-id';
import { getGithubByProjectId } from './lib/get-github-by-project-id';
import { getGithubWriteContext } from './lib/get-github-write-context';
import { getSlackByProjectId } from './lib/get-slack-by-project-id';
import { upsertDiscordProjectIntegration } from './lib/upsert-discord-project-integration';
import { upsertGithubProjectIntegration } from './lib/upsert-github-project-integration';
import { upsertSlackProjectIntegration } from './lib/upsert-slack-project-integration';

export class ProjectIntegrations {
	static getGithubByProjectId = getGithubByProjectId;
	static getGithubWriteContext = getGithubWriteContext;
	static getDiscordByProjectId = getDiscordByProjectId;
	static deleteDiscordByProjectId = deleteDiscordByProjectId;
	static upsertDiscord = upsertDiscordProjectIntegration;
	static getSlackByProjectId = getSlackByProjectId;
	static deleteSlackByProjectId = deleteSlackByProjectId;
	static upsertSlack = upsertSlackProjectIntegration;
	static deleteGithubByProjectId = deleteGithubByProjectId;
	static upsertGithub = upsertGithubProjectIntegration;
}
