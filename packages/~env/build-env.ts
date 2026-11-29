import { RASPUTIN_RESEND_FROM } from '~core/constants';
import type { PublicFeatures } from '~core/data-types';
import { type DeploymentMode, type DeploymentOrigins, resolveDeployment } from './deployment';
import { type Features, resolveFeatures, toPublicFeatures } from './features';

const MOCK_DATABASE_URL = 'postgresql://mock:mock@127.0.0.1:5432/mock';

type Env = {
	ENVIRONMENT: 'dev' | 'prod';
	deploymentMode: DeploymentMode;
	origins: DeploymentOrigins;
	features: Features;
	publicFeatures: PublicFeatures;
	core: {
		BETTER_AUTH_SECRET: string | undefined;
		HASH_PEPPER: string | undefined;
		OPENCODE_SERVER_HASH_PEPPER: string | undefined;
	};
	redis: {
		REDIS_URL: string | undefined;
	};
	github: {
		APP_ID: string | undefined;
		APP_PRIVATE_KEY: string | undefined;
		CLIENT_ID: string | undefined;
		GITHUB_STATE_SECRET: string | undefined;
		GITHUB_WEBHOOK_SECRET: string | undefined;
		SLUG: string | undefined;
	};
	composio: {
		API_KEY: string | undefined;
		SESSION_API_KEY: string | undefined;
	};
	slack: {
		INTERNAL_BOT_USER_OAUTH_TOKEN: string | undefined;
		productionApp: {
			CLIENT_ID: string | undefined;
			CLIENT_SECRET: string | undefined;
			SIGNING_SECRET: string | undefined;
			STATE_SECRET: string | undefined;
			APP_ID: string | undefined;
		};
	};
	rasputinProjects: {
		server: {
			RASPUTIN_PROJECT_API_SERVER_KEY: string | undefined;
			RASPUTIN_API_SERVER_DSN_URL: string | undefined;
		};
		RASPUTIN_PROJECT_API_SVELTEKIT_KEY: string | undefined;
		worker: {
			RASPUTIN_PROJECT_WORKER_KEY: string | undefined;
			RASPUTIN_WORKER_DSN_URL: string | undefined;
		};
	};
	discord: {
		APPLICATION_ID: string | undefined;
		PUBLIC_KEY: string | undefined;
		BOT_TOKEN: string | undefined;
		STATE_SECRET: string | undefined;
	};
	vercel: {
		AI_GATEWAY_API_KEY: string | undefined;
	};
	typesafeAi: {
		API_KEY: string | undefined;
	};
	boxd: {
		API_KEY: string | undefined;
		ORG: string | undefined;
		SLUG: string | undefined;
	};
	database: {
		POOLED_URL: string | undefined;
		DIRECT_URL: string | undefined;
	};
	google: {
		PROJECT_ID: string | undefined;
		CLIENT_ID: string | undefined;
		CLIENT_SECRET: string | undefined;
	};
	neonObjectStorage: {
		ACCESS_KEY_ID: string | undefined;
		SECRET_ACCESS_KEY: string | undefined;
		ENDPOINT_URL: string | undefined;
		PUBLIC_ENDPOINT_URL: string | undefined;
		REGION: string;
	};
	resend: {
		API_KEY: string | undefined;
		FROM: string | undefined;
	};
	stripe: {
		SECRET_KEY: string | undefined;
		WEBHOOK_SECRET: string | undefined;
	};
};

const trimmed = (value: string | undefined): string | undefined => {
	const next = value?.trim();
	return next ? next : undefined;
};

const read = (source: NodeJS.Dict<string>, name: string): string | undefined => {
	const value = trimmed(source[name]);
	if (value) return value;
	if (source.MOCK_ENV) return 'mock';
	return undefined;
};

const readDatabaseUrl = (source: NodeJS.Dict<string>, name: string): string | undefined => {
	const value = trimmed(source[name]);
	if (value) return value;
	if (source.MOCK_ENV) return MOCK_DATABASE_URL;
	return undefined;
};

const readPem = (source: NodeJS.Dict<string>, name: string): string | undefined => {
	return read(source, name)?.replace(/\\n/g, '\n');
};

export const buildEnv = (source: NodeJS.Dict<string>): Env => {
	const deployment = resolveDeployment(source);
	const environment: Env['ENVIRONMENT'] = source.ENVIRONMENT === 'prod' ? 'prod' : 'dev';

	const env: Omit<Env, 'features' | 'publicFeatures'> = {
		ENVIRONMENT: environment,
		deploymentMode: deployment.mode,
		origins: deployment.origins,
		core: {
			BETTER_AUTH_SECRET: read(source, 'BETTER_AUTH_SECRET'),
			HASH_PEPPER: read(source, 'HASH_PEPPER'),
			OPENCODE_SERVER_HASH_PEPPER: read(source, 'OPENCODE_SERVER_HASH_PEPPER'),
		},
		redis: {
			REDIS_URL: read(source, 'REDIS_URL'),
		},
		github: {
			APP_ID: read(source, 'GITHUB_APP_ID'),
			APP_PRIVATE_KEY: readPem(source, 'GITHUB_APP_PRIVATE_KEY'),
			CLIENT_ID: read(source, 'GITHUB_CLIENT_ID'),
			GITHUB_STATE_SECRET: read(source, 'GITHUB_STATE_SECRET'),
			GITHUB_WEBHOOK_SECRET: read(source, 'GITHUB_WEBHOOK_SECRET'),
			SLUG: read(source, 'GITHUB_SLUG'),
		},
		composio: {
			API_KEY: read(source, 'COMPOSIO_API_KEY'),
			SESSION_API_KEY: read(source, 'COMPOSIO_SESSION_API_KEY'),
		},
		slack: {
			INTERNAL_BOT_USER_OAUTH_TOKEN: read(source, 'SLACK_INTERNAL_BOT_USER_OAUTH_TOKEN'),
			productionApp: {
				CLIENT_ID: read(source, 'SLACK_PRODUCTION_APP_CLIENT_ID'),
				CLIENT_SECRET: read(source, 'SLACK_PRODUCTION_APP_CLIENT_SECRET'),
				SIGNING_SECRET: read(source, 'SLACK_PRODUCTION_APP_SIGNING_SECRET'),
				STATE_SECRET: read(source, 'SLACK_PRODUCTION_APP_STATE_SECRET'),
				APP_ID: read(source, 'SLACK_PRODUCTION_APP_ID'),
			},
		},
		rasputinProjects: {
			server: {
				RASPUTIN_PROJECT_API_SERVER_KEY: read(source, 'RASPUTIN_PROJECT_API_SERVER_KEY'),
				RASPUTIN_API_SERVER_DSN_URL: read(source, 'RASPUTIN_API_SERVER_DSN_URL'),
			},
			RASPUTIN_PROJECT_API_SVELTEKIT_KEY: read(source, 'RASPUTIN_PROJECT_API_SVELTEKIT_KEY'),
			worker: {
				RASPUTIN_PROJECT_WORKER_KEY: read(source, 'RASPUTIN_PROJECT_WORKER_KEY'),
				RASPUTIN_WORKER_DSN_URL: read(source, 'RASPUTIN_WORKER_DSN_URL'),
			},
		},
		discord: {
			APPLICATION_ID: read(source, 'DISCORD_APPLICATION_ID'),
			PUBLIC_KEY: read(source, 'DISCORD_PUBLIC_KEY'),
			BOT_TOKEN: read(source, 'DISCORD_BOT_TOKEN'),
			STATE_SECRET: read(source, 'DISCORD_STATE_SECRET'),
		},
		vercel: {
			AI_GATEWAY_API_KEY: read(source, 'AI_GATEWAY_API_KEY'),
		},
		typesafeAi: {
			API_KEY: read(source, 'TYPESAFE_AI_API_KEY'),
		},
		boxd: {
			API_KEY: read(source, 'BOXD_API_KEY'),
			ORG: read(source, 'BOXD_ORG'),
			SLUG: read(source, 'BOXD_SLUG'),
		},
		database: {
			POOLED_URL: readDatabaseUrl(source, 'DATABASE_URL_POOLED'),
			DIRECT_URL: readDatabaseUrl(source, 'DATABASE_URL'),
		},
		google: {
			PROJECT_ID: read(source, 'GOOGLE_PROJECT_ID'),
			CLIENT_ID: read(source, 'GOOGLE_CLIENT_ID'),
			CLIENT_SECRET: read(source, 'GOOGLE_CLIENT_SECRET'),
		},
		neonObjectStorage: {
			ACCESS_KEY_ID: read(source, 'AWS_ACCESS_KEY_ID'),
			SECRET_ACCESS_KEY: read(source, 'AWS_SECRET_ACCESS_KEY'),
			ENDPOINT_URL: read(source, 'AWS_ENDPOINT_URL_S3'),
			PUBLIC_ENDPOINT_URL:
				trimmed(source.AWS_PUBLIC_ENDPOINT_URL_S3) ?? read(source, 'AWS_ENDPOINT_URL_S3'),
			REGION: trimmed(source.AWS_REGION) ?? 'eu-central-1',
		},
		resend: {
			API_KEY: read(source, 'RESEND_API_KEY'),
			FROM:
				trimmed(source.RESEND_FROM) ??
				(deployment.mode === 'cloud' ? RASPUTIN_RESEND_FROM : undefined),
		},
		stripe: {
			SECRET_KEY: read(source, 'STRIPE_SECRET_KEY'),
			WEBHOOK_SECRET: read(source, 'STRIPE_WEBHOOK_SECRET'),
		},
	};

	const features = resolveFeatures(deployment.mode, environment, env);

	return {
		...env,
		features,
		publicFeatures: toPublicFeatures(features),
	};
};
