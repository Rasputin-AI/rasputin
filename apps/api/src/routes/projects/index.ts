import { Elysia } from 'elysia';
import { createOnboardingProjectHandler } from './create-onboarding-project.handler';
import { createProjectHandler } from './create-project.handler';
import { createProjectApiKeyHandler } from './create-project-api-key.handler';
import { createProjectDsnHandler } from './create-project-dsn.handler';
import { deleteProjectHandler } from './delete-project.handler';
import { deleteProjectApiKeyHandler } from './delete-project-api-key.handler';
import { deleteProjectDsnHandler } from './delete-project-dsn.handler';
import { deleteProjectToolkitBindingHandler } from './delete-project-toolkit-binding.handler';
import { getProjectHandler } from './get-project.handler';
import { getProjectContextHandler } from './get-project-context.handler';
import { getProjectIntegrationsHandler } from './get-project-integrations.handler';
import { getProjectSettingsHandler } from './get-project-settings.handler';
import { getProjectToolkitBindingsHandler } from './get-project-toolkit-bindings.handler';
import { getProjectsHandler } from './get-projects.handler';
import { patchProjectDiscordHandler } from './patch-project-discord.handler';
import { patchProjectGithubHandler } from './patch-project-github.handler';
import { patchProjectSettingsHandler } from './patch-project-settings.handler';
import { patchProjectSlackHandler } from './patch-project-slack.handler';
import { putProjectToolkitBindingHandler } from './put-project-toolkit-binding.handler';

export const projectsRoute = new Elysia().group('/projects', (group) =>
	group
		.use(getProjectsHandler)
		.use(createOnboardingProjectHandler)
		.use(createProjectHandler)
		.use(getProjectHandler)
		.use(getProjectContextHandler)
		.use(deleteProjectHandler)
		.use(getProjectSettingsHandler)
		.use(patchProjectSettingsHandler)
		.use(createProjectDsnHandler)
		.use(deleteProjectDsnHandler)
		.use(createProjectApiKeyHandler)
		.use(deleteProjectApiKeyHandler)
		.use(patchProjectGithubHandler)
		.use(patchProjectDiscordHandler)
		.use(patchProjectSlackHandler)
		.use(getProjectIntegrationsHandler)
		.use(getProjectToolkitBindingsHandler)
		.use(putProjectToolkitBindingHandler)
		.use(deleteProjectToolkitBindingHandler),
);
