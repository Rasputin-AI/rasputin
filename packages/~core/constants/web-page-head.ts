import { ROUTES } from './routes';

export const PAGE_HEAD_DESCRIPTION_MAX_LENGTH = 125;

export type JsonLdKind = 'home' | 'pricing' | 'docsIndex' | 'techArticle' | 'blogIndex';

export type LlmsGroup =
	| 'product'
	| 'sdk'
	| 'recorder'
	| 'errors'
	| 'security'
	| 'blog'
	| 'optional';

export type PageHead = {
	title: string;
	description: string;
	jsonLd?: JsonLdKind;
	markdown?: boolean;
	llms?: {
		group: LlmsGroup;
		label?: string;
		description?: string;
	};
};

const publicPage = (
	head: { title: string; description: string },
	discovery: {
		jsonLd: JsonLdKind;
		llms?: PageHead['llms'];
	},
): PageHead => ({
	...head,
	markdown: true,
	jsonLd: discovery.jsonLd,
	...(discovery.llms ? { llms: discovery.llms } : {}),
});

const techArticle = (
	head: { title: string; description: string },
	llms?: PageHead['llms'],
): PageHead => publicPage(head, { jsonLd: 'techArticle', llms });

const landing = publicPage(
	{
		title: 'Runtime context for coding agents',
		description:
			'Track performance and errors in production, inspect recorded executions, and share runtime context with your coding agent.',
	},
	{ jsonLd: 'home', llms: { group: 'product', label: 'Rasputin' } },
);

const signIn: PageHead = {
	title: 'Sign in',
	description:
		'Sign in or create a Rasputin account to manage projects, review production errors, and run investigations.',
};

const pricing = publicPage(
	{
		title: 'Pricing',
		description:
			'Explore Rasputin pricing: free, pro, and scale plans, unlimited projects, monthly credits, metrics storage, and recordings.',
	},
	{
		jsonLd: 'pricing',
		llms: { group: 'optional', description: 'Free, Pro, and Scale plans.' },
	},
);

const privacyPolicy: PageHead = {
	title: 'Privacy policy',
	description:
		'How Rasputin collects, uses, and shares personal information when you use the cloud product and website.',
	markdown: true,
	llms: {
		group: 'optional',
		description: 'How Rasputin collects and uses personal information.',
	},
};

const termsOfService: PageHead = {
	title: 'Terms of service',
	description: 'Terms that govern your use of the hosted Rasputin product and website.',
	markdown: true,
	llms: {
		group: 'optional',
		description: 'Terms that govern use of Rasputin.',
	},
};

const blog = publicPage(
	{
		title: 'Blog',
		description:
			'Engineering deep-dives, technical insights, product updates, and ideas on building reliable software from the Rasputin team.',
	},
	{
		jsonLd: 'blogIndex',
		llms: {
			group: 'blog',
			description: 'Notes on runtime context, production executions, and debugging with evidence.',
		},
	},
);

const verifyEmail: PageHead = {
	title: 'Verify email',
	description: 'Enter the code we sent to verify your Rasputin account and continue setup.',
};

const mcpConsent: PageHead = {
	title: 'Connect to Rasputin',
	description: 'Approve or deny an application that wants to view your Rasputin projects.',
};

const onboarding: PageHead = {
	title: 'Onboarding',
	description:
		'Set up Rasputin: create your organization, connect GitHub and alerts, and configure your first project.',
};

const acceptInvitation: PageHead = {
	title: 'Join organization',
	description: 'Accept your Rasputin organization invitation and join your team.',
};

const docsWelcome = publicPage(
	{
		title: 'Documentation',
		description: 'Everything you and your agent need to understand and fix production issues.',
	},
	{
		jsonLd: 'docsIndex',
		llms: {
			group: 'product',
			description:
				'SDK setup, performance metrics, error reporting, recordings, MCP, and security.',
		},
	},
);

const docsSdks = publicPage(
	{
		title: 'SDKs',
		description: 'Install a Rasputin SDK and understand production at the function level.',
	},
	{
		jsonLd: 'docsIndex',
		llms: {
			group: 'product',
			description: 'Node.js, Bun, Elysia, and SvelteKit.',
		},
	},
);

const mcp = techArticle(
	{
		title: 'MCP',
		description: 'Point your agent at the Rasputin MCP server.',
	},
	{
		group: 'product',
		description: 'OAuth MCP for Cursor, Claude Code, Codex, OpenCode, and Antigravity.',
	},
);

const selfHost = techArticle(
	{
		title: 'Self-host Rasputin',
		description: 'Learn how to configure and deploy Rasputin with Docker.',
	},
	{
		group: 'product',
		description: 'Install Rasputin on a Linux server with Docker Compose.',
	},
);

const installation = {
	title: 'Installation',
	description:
		'Install the Rasputin SDK for this stack, set a release, and create a client to capture production errors.',
};

const sveltekitInstallation = techArticle(
	{
		title: 'SvelteKit installation',
		description:
			'Install the Rasputin SvelteKit SDK, Vite plugin, and server hooks to capture server errors.',
	},
	{
		group: 'sdk',
		label: 'SvelteKit',
		description: 'Integrate Rasputin with a SvelteKit application.',
	},
);

const configureReleases = {
	title: 'Configure releases',
	description:
		'Expose the git commit SHA when your service runs so Rasputin maps errors to the deployed release.',
};

const sveltekitConfigureReleases = techArticle({
	title: 'Configure releases',
	description:
		'Expose the git commit SHA in SvelteKit builds and on the server so Rasputin maps errors to the deployed release.',
});

const captureErrors = {
	title: 'Capture & report errors',
	description:
		'Capture handled errors from your app, flush before short-lived work exits, and send production errors to Rasputin.',
};

const sveltekitCaptureErrors = techArticle({
	title: 'Capture & report errors',
	description:
		'Capture handled errors from SvelteKit server code, flush before short-lived work exits, and send to Rasputin.',
});

const runtimeRecorder = {
	title: 'Runtime recorder',
	description:
		'Record calls, arguments, and returns in scoped executions. Saved on failure or with Capture for the next matching executions.',
};

const runtimeRecorderSetup = {
	title: 'Instrumentation & executions',
	description:
		'Enable auto-instrumentation, scope each execution, and tune what the runtime recorder keeps.',
};

const sveltekitRuntimeRecorderSetup = techArticle({
	title: 'Instrumentation & executions',
	description:
		'Confirm SvelteKit auto-instrumentation, scope non-HTTP executions, and tune the runtime recorder.',
});

const runtimeRecorderCompatibility = {
	title: 'Auto-instrumentation support',
	description:
		'Which Node.js and Bun runtimes and build setups support Rasputin auto-instrumentation for the runtime recorder.',
};

const sveltekitRuntimeRecorderCompatibility = techArticle({
	title: 'Auto-instrumentation support',
	description:
		'Which SvelteKit adapters and runtimes support Rasputin auto-instrumentation with the Vite plugin.',
});

const securityOverview = {
	title: 'Security',
	description:
		'How Rasputin encrypts telemetry, redacts sensitive fields, and uses LLM providers that do not train on your data.',
};

const securityDataHandling = {
	title: 'Data handling',
	description:
		'How Rasputin encrypts the data you send, what it is used for, and how LLM providers retain nothing.',
};

const securityRedaction = {
	title: 'Redaction',
	description: 'Hide secrets with automatic key masking, redactKeys, and @rasputin-ignore-file.',
};

const securityCompliance = {
	title: 'Compliance',
	description: 'How Rasputin processes your data and which third parties it sends work to.',
};

const sdks = ROUTES.web.documentation.sdks;

const sdkInstallLabel = {
	node: 'Node.js',
	bun: 'Bun',
	elysia: 'Elysia',
	express: 'Express',
	fastify: 'Fastify',
	hono: 'Hono',
} as const;

const recorderOverviewLabel = {
	node: 'Node.js runtime recorder',
	bun: 'Bun runtime recorder',
	elysia: 'Elysia runtime recorder',
	express: 'Express runtime recorder',
	fastify: 'Fastify runtime recorder',
	hono: 'Hono runtime recorder',
	sveltekit: 'SvelteKit runtime recorder',
} as const;

export const WEB_APP_PAGE_HEAD = {
	errorGroup: {
		title: 'Error',
		description:
			'Review occurrences, stack traces, and investigations for this production error in Rasputin.',
	},
	errorGroupLoading: {
		title: 'Error',
		description:
			'Open a production error in Rasputin: occurrences, stack traces, and investigation tools.',
	},
	investigation: {
		title: 'Investigation',
		description:
			'Review this Rasputin investigation: agent analysis, runtime evidence, and suggested fixes for the error.',
	},
	investigationLoading: {
		title: 'Investigation',
		description:
			'Open a Rasputin investigation to review agent analysis and evidence for a production error.',
	},
	executionType: {
		title: 'Execution',
		description: 'Review recordings and capture sessions for this execution in Rasputin.',
	},
	executionTypeLoading: {
		title: 'Execution',
		description: 'Open an execution in Rasputin to review recordings and capture sessions.',
	},
	project: {
		title: 'Project',
		description: 'Manage this Rasputin project: errors, integrations, API keys, and settings.',
	},
	projectLoading: {
		title: 'Project',
		description: 'Load project details in Rasputin: errors, integrations, API keys, and settings.',
	},
	orgProjects: {
		title: 'Projects',
		description: 'View and manage Rasputin projects in your organization.',
	},
	orgIntegrations: {
		title: 'Integrations',
		description: 'Connect GitHub, Slack, Discord, and alerts for your Rasputin organization.',
	},
	orgTeam: {
		title: 'Team',
		description: 'Manage members and invitations for your Rasputin organization.',
	},
	orgUsage: {
		title: 'Billing & Usage',
		description: 'Review your Rasputin plan, credits, and organization usage.',
	},
	acceptInvitation,
} as const satisfies Record<string, PageHead>;

export const WEB_PAGE_HEAD_BY_PATH: Record<string, PageHead> = Object.fromEntries([
	[ROUTES.web.root, landing],
	[ROUTES.web.auth, signIn],
	[ROUTES.web.mcpConsent, mcpConsent],
	[ROUTES.web.verifyEmail, verifyEmail],
	[ROUTES.web.pricing, pricing],
	[ROUTES.web.privacyPolicy, privacyPolicy],
	[ROUTES.web.termsOfService, termsOfService],
	[ROUTES.web.blog, blog],
	[ROUTES.web.onboarding, onboarding],
	[ROUTES.web.documentation.root, docsWelcome],
	[ROUTES.web.documentation.mcp, mcp],
	[ROUTES.web.documentation.selfHost, selfHost],
	[sdks.root, docsSdks],
	[sdks.sveltekit.installation, sveltekitInstallation],
	[sdks.sveltekit.releaseSetup, sveltekitConfigureReleases],
	[sdks.sveltekit.basicUsage, sveltekitCaptureErrors],
	[
		sdks.sveltekit.runtimeRecorder.overview,
		techArticle(runtimeRecorder, {
			group: 'recorder',
			label: recorderOverviewLabel.sveltekit,
			description:
				'Record calls inside scoped executions. Saved on failure, or with Capture for the next matching executions.',
		}),
	],
	[sdks.sveltekit.runtimeRecorder.setup, sveltekitRuntimeRecorderSetup],
	[sdks.sveltekit.runtimeRecorder.compatibility, sveltekitRuntimeRecorderCompatibility],
	...(['node', 'bun', 'elysia', 'express', 'fastify', 'hono'] as const).flatMap((platform) => {
		const routes = sdks[platform];
		const installLabel = sdkInstallLabel[platform];
		const recorderLabel = recorderOverviewLabel[platform];
		const nodeErrors = platform === 'node';
		const nodeRecorderDetail = platform === 'node';
		const nodeSecurity = platform === 'node';

		return [
			[
				routes.installation,
				techArticle(installation, {
					group: 'sdk',
					label: installLabel,
					description: `Install and initialize Rasputin in a ${installLabel} application.`,
				}),
			],
			[
				routes.releaseSetup,
				techArticle(
					configureReleases,
					nodeErrors
						? {
								group: 'errors',
								label: 'Node.js release configuration',
								description: 'Associate errors with an application release and source code.',
							}
						: undefined,
				),
			],
			[
				routes.basicUsage,
				techArticle(
					captureErrors,
					nodeErrors
						? {
								group: 'errors',
								label: 'Node.js error reporting',
								description: 'Capture errors automatically or explicitly with the SDK.',
							}
						: undefined,
				),
			],
			[
				routes.runtimeRecorder.overview,
				techArticle(runtimeRecorder, {
					group: 'recorder',
					label: recorderLabel,
					description:
						'Record calls inside scoped executions. Saved on failure, or with Capture for the next matching executions.',
				}),
			],
			[
				routes.runtimeRecorder.setup,
				techArticle(
					runtimeRecorderSetup,
					nodeRecorderDetail
						? {
								group: 'recorder',
								label: 'Node.js instrumentation and executions',
								description: 'Configure recorded executions and instrumentation.',
							}
						: undefined,
				),
			],
			[
				routes.runtimeRecorder.compatibility,
				techArticle(
					runtimeRecorderCompatibility,
					nodeRecorderDetail
						? {
								group: 'recorder',
								label: 'Node.js auto-instrumentation',
								description: 'Understand automatic instrumentation and compatibility limits.',
							}
						: undefined,
				),
			],
			[
				routes.security.overview,
				techArticle(
					securityOverview,
					nodeSecurity
						? {
								group: 'security',
								label: 'Security',
								description: securityOverview.description,
							}
						: undefined,
				),
			],
			[
				routes.security.dataHandling,
				techArticle(
					securityDataHandling,
					nodeSecurity
						? {
								group: 'security',
								label: 'Data handling',
								description:
									'TLS in transit, how your data is used, and zero-retention LLM providers.',
							}
						: undefined,
				),
			],
			[
				routes.security.redaction,
				techArticle(
					securityRedaction,
					nodeSecurity
						? {
								group: 'security',
								label: 'Redaction',
								description: 'Automatic key masking, redactKeys, and @rasputin-ignore-file.',
							}
						: undefined,
				),
			],
			[
				routes.security.compliance,
				techArticle(
					securityCompliance,
					nodeSecurity
						? {
								group: 'security',
								label: 'Compliance',
								description: 'Privacy and subprocessors.',
							}
						: undefined,
				),
			],
		];
	}),
	...(['sveltekit'] as const).flatMap((platform) => {
		const routes = sdks[platform].security;
		return [
			[routes.overview, techArticle(securityOverview)],
			[routes.dataHandling, techArticle(securityDataHandling)],
			[routes.redaction, techArticle(securityRedaction)],
			[routes.compliance, techArticle(securityCompliance)],
		];
	}),
]);

for (const { title, description } of [
	...Object.values(WEB_PAGE_HEAD_BY_PATH),
	...Object.values(WEB_APP_PAGE_HEAD),
]) {
	if (description.length > PAGE_HEAD_DESCRIPTION_MAX_LENGTH) {
		throw new Error(
			`"${title}" description is ${description.length} characters (max ${PAGE_HEAD_DESCRIPTION_MAX_LENGTH}).`,
		);
	}
}
