import { z } from 'zod';
import { dateSchema, textIdSchema } from './schema-primitives';

const projectIntegrationKindSchema = z.enum(['github', 'slack', 'discord']);

const projectIntegrationBaseSchema = z.object({
	id: textIdSchema,
	project_id: textIdSchema,
	created_at: dateSchema,
	updated_at: dateSchema,
});

const githubIntegrationConfigSchema = z.object({
	repo_full_name: z.string().min(1).nullable(),
});

const discordIntegrationConfigSchema = z.object({
	channel_id: z.string().regex(/^\d+$/),
});

const slackIntegrationConfigSchema = z.object({
	channel_id: z.string().regex(/^[CG][A-Z0-9]+$/),
});

const githubProjectIntegrationSchema = projectIntegrationBaseSchema.extend({
	kind: z.literal('github'),
	github_installation_id: textIdSchema.nullable(),
	guild_id: z.null(),
	slack_installation_id: z.null(),
	config: githubIntegrationConfigSchema,
});

const discordProjectIntegrationSchema = projectIntegrationBaseSchema.extend({
	kind: z.literal('discord'),
	github_installation_id: z.null(),
	guild_id: textIdSchema.nullable(),
	slack_installation_id: z.null(),
	config: discordIntegrationConfigSchema,
});

const slackProjectIntegrationSchema = projectIntegrationBaseSchema.extend({
	kind: z.literal('slack'),
	github_installation_id: z.null(),
	guild_id: z.null(),
	slack_installation_id: textIdSchema.nullable(),
	config: slackIntegrationConfigSchema,
});

const projectIntegrationSchema = z.discriminatedUnion('kind', [
	githubProjectIntegrationSchema,
	discordProjectIntegrationSchema,
	slackProjectIntegrationSchema,
]);

export type ProjectIntegrationKind = z.infer<typeof projectIntegrationKindSchema>;
export type GithubIntegrationConfig = z.infer<typeof githubIntegrationConfigSchema>;
export type DiscordIntegrationConfig = z.infer<typeof discordIntegrationConfigSchema>;
export type SlackIntegrationConfig = z.infer<typeof slackIntegrationConfigSchema>;
export type GithubProjectIntegrationSchema = z.infer<typeof githubProjectIntegrationSchema>;
export type DiscordProjectIntegrationSchema = z.infer<typeof discordProjectIntegrationSchema>;
export type SlackProjectIntegrationSchema = z.infer<typeof slackProjectIntegrationSchema>;
export type ProjectIntegrationSchema = z.infer<typeof projectIntegrationSchema>;
