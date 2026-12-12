const securityDocs = (
	platform: 'node' | 'bun' | 'elysia' | 'express' | 'fastify' | 'hono' | 'koa' | 'sveltekit',
) => ({
	overview: `/docs/sdks/${platform}/security`,
	dataHandling: `/docs/sdks/${platform}/security/data-handling`,
	redaction: `/docs/sdks/${platform}/security/redaction`,
	compliance: `/docs/sdks/${platform}/security/compliance`,
});

const sdkDocs = (
	platform: 'node' | 'bun' | 'elysia' | 'express' | 'fastify' | 'hono' | 'koa' | 'sveltekit',
) => ({
	installation: `/docs/sdks/${platform}/installation`,
	releaseSetup: `/docs/sdks/${platform}/configure-releases`,
	basicUsage: `/docs/sdks/${platform}/basic-usage`,
	runtimeRecorder: {
		overview: `/docs/sdks/${platform}/runtime-recorder`,
		executions: `/docs/sdks/${platform}/runtime-recorder/executions`,
		configuration: `/docs/sdks/${platform}/runtime-recorder/configuration`,
	},
	security: securityDocs(platform),
});

/** SDKs that also have an "Instrument your code" page. SvelteKit does that during installation. */
const serverDocs = (
	platform: 'node' | 'bun' | 'elysia' | 'express' | 'fastify' | 'hono' | 'koa',
) => {
	const docs = sdkDocs(platform);

	return {
		...docs,
		runtimeRecorder: {
			...docs.runtimeRecorder,
			setup: `/docs/sdks/${platform}/runtime-recorder/setup`,
		},
	};
};

const projectErrorGroup = (projectId: string, errorGroupId: string) =>
	`/dashboard/project/${projectId}/errors/${errorGroupId}`;

export const ROUTES = {
	web: {
		root: '/',
		auth: '/auth',
		mcpConsent: '/auth/mcp-consent',
		verifyEmail: '/auth/verify-email',
		pricing: '/pricing',
		privacyPolicy: '/privacy-policy',
		termsOfService: '/terms-of-service',
		blog: '/blog',
		blogPost: (slug: string) => `/blog/${slug}`,
		scan: (slug: string) => `/scan/${slug}`,
		onboarding: '/onboarding',
		acceptInvitation: '/accept-organization-invite',
		agentOnboarding: '/agent-onboarding/SKILL.md',
		documentation: {
			root: '/docs',
			mcp: '/docs/mcp',
			selfHost: '/docs/self-host',
			sdks: {
				root: '/docs/sdks',
				compatibility: '/docs/sdks/compatibility',
				node: serverDocs('node'),
				bun: serverDocs('bun'),
				elysia: serverDocs('elysia'),
				express: serverDocs('express'),
				fastify: serverDocs('fastify'),
				hono: serverDocs('hono'),
				koa: serverDocs('koa'),
				sveltekit: sdkDocs('sveltekit'),
			},
		},
		dashboard: {
			root: '/dashboard',
			investigations: '/dashboard/investigations',
			org: (organizationId: string) => `/dashboard/org/${organizationId}`,
			orgIntegrations: (organizationId: string) => `/dashboard/org/${organizationId}/integrations`,
			orgTeam: (organizationId: string) => `/dashboard/org/${organizationId}/team`,
			orgUsage: (organizationId: string) => `/dashboard/org/${organizationId}/usage`,
			project: (projectId: string) => `/dashboard/project/${projectId}`,
			projectExecutions: (projectId: string) => `/dashboard/project/${projectId}/executions`,
			projectFunctions: (projectId: string) => `/dashboard/project/${projectId}/functions`,
			projectExecutionType: (projectId: string, executionTypeId: string) =>
				`/dashboard/project/${projectId}/executions/${executionTypeId}`,
			projectIntegrations: (projectId: string) => `/dashboard/project/${projectId}/integrations`,
			projectSettings: (projectId: string) => `/dashboard/project/${projectId}/settings`,
			projectErrorGroup,
			projectErrorGroupInvestigation: (
				projectId: string,
				errorGroupId: string,
				investigationId = '',
			) =>
				`${projectErrorGroup(projectId, errorGroupId)}?investigation=${encodeURIComponent(investigationId)}`,
		},
	},
};
