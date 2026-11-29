import { ProjectSchema } from '@schemas';
import { Elysia, t } from 'elysia';
import { res, userPlugin } from '@/plugins';
import { TABLES } from '~core/constants';
import { db } from '~db';
import env from '~env';
import { Github } from '~integrations/server';
import { insertProjectCredentials } from './lib/insert-project-credentials';
import { sendOnboardingWelcomeEmail } from './lib/send-onboarding-welcome-email';

const reqDTO = t.Object({
	name: t.String(),
	github_installation_id: t.String(),
	github_repo_full_name: t.String(),
	discord_channel_id: t.Optional(t.String()),
	slack_channel_id: t.Optional(t.String()),
});

const resDTO = t.Object({
	project: ProjectSchema,
	api_key: t.String(),
	dsn: t.String(),
});

const { guard, plugin } = userPlugin;
export const createOnboardingProjectHandler = new Elysia().use(plugin).post(
	'/onboarding',
	async ({ body, session, user, res, contextId }) => {
		const organizationId = session.activeOrganizationId;
		if (!organizationId) return res.badRequest('No organization selected');

		const name = body.name.trim();
		if (!name) return res.badRequest('Project name is required');

		if (!body.github_repo_full_name.trim()) {
			return res.badRequest('GitHub repository is required');
		}

		const discordChannelId = body.discord_channel_id?.trim() ?? '';
		const slackChannelId = body.slack_channel_id?.trim() ?? '';

		if (discordChannelId && !/^\d+$/.test(discordChannelId)) {
			return res.badRequest('Invalid Discord channel ID');
		}

		if (slackChannelId && !/^[CG][A-Z0-9]+$/.test(slackChannelId)) {
			return res.badRequest('Invalid Slack channel ID');
		}

		const [githubInstallation, discordConnection, slackInstallation] = await Promise.all([
			db
				.selectFrom(TABLES.GithubInstallation)
				.select(['id', 'installation_id'])
				.where('id', '=', body.github_installation_id)
				.where('organization_id', '=', organizationId)
				.executeTakeFirst(),
			db
				.selectFrom(TABLES.DiscordGuildConnection)
				.select('id')
				.where('organization_id', '=', organizationId)
				.orderBy('created_at', 'asc')
				.executeTakeFirst(),
			db
				.selectFrom(TABLES.SlackInstallation)
				.select('id')
				.where('organization_id', '=', organizationId)
				.orderBy('created_at', 'asc')
				.executeTakeFirst(),
		]);

		if (!githubInstallation) return res.badRequest('GitHub installation not found');
		if (discordChannelId && !discordConnection) {
			return res.badRequest('Discord is not connected for this organization');
		}
		if (slackChannelId && !slackInstallation) {
			return res.badRequest('Slack is not connected for this organization');
		}

		const repositories = await Github.listInstallationRepos(
			Number(githubInstallation.installation_id),
		);

		const repositoryExists = repositories.some(
			(repository) => repository.full_name === body.github_repo_full_name,
		);

		if (!repositoryExists) {
			return res.badRequest('GitHub repository is no longer available');
		}

		const pepper = env.core.HASH_PEPPER;
		if (!pepper) return res.serverError('Hash pepper is not set');

		const created = await db.transaction().execute(async (trx) => {
			const organization = await trx
				.selectFrom(TABLES.Organization)
				.select('onboarding_completed_at')
				.where('id', '=', organizationId)
				.executeTakeFirst();

			const createdProject = await trx
				.insertInto(TABLES.Project)
				.values({ name, organization_id: organizationId })
				.returningAll()
				.executeTakeFirstOrThrow();

			const credentials = await insertProjectCredentials(trx, createdProject.id, name, pepper);

			await trx
				.insertInto(TABLES.ProjectIntegration)
				.values({
					project_id: createdProject.id,
					kind: 'github',
					github_installation_id: githubInstallation.id,
					config: { repo_full_name: body.github_repo_full_name },
				})
				.execute();

			if (discordChannelId && discordConnection) {
				await trx
					.insertInto(TABLES.ProjectIntegration)
					.values({
						project_id: createdProject.id,
						kind: 'discord',
						guild_id: discordConnection.id,
						config: { channel_id: discordChannelId },
					})
					.execute();
			}

			if (slackChannelId && slackInstallation) {
				await trx
					.insertInto(TABLES.ProjectIntegration)
					.values({
						project_id: createdProject.id,
						kind: 'slack',
						slack_installation_id: slackInstallation.id,
						config: { channel_id: slackChannelId },
					})
					.execute();
			}

			await trx
				.updateTable(TABLES.Organization)
				.set({ onboarding_completed_at: new Date() })
				.where('id', '=', organizationId)
				.execute();

			return {
				project: createdProject,
				shouldSendWelcome: !organization?.onboarding_completed_at,
				...credentials,
			};
		});

		if (created.shouldSendWelcome) {
			void sendOnboardingWelcomeEmail({
				organizationId,
				userId: user.id,
				email: user.email,
				name: user.name,
				contextId,
			});
		}

		return res.ok({ project: created.project, api_key: created.apiKey, dsn: created.dsn });
	},
	{ ...guard, body: reqDTO, response: res(resDTO) },
);
