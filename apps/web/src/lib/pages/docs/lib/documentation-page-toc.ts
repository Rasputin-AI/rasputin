export type DocumentationSection = {
	id: string;
	label: string;
	depth: 0 | 1;
};

export const SDKS_SECTIONS = {
	chooseYourSDK: {
		id: 'choose-your-sdk',
		label: 'Choose your SDK',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const MCP_SECTIONS = {
	whatTheAgentCanDo: {
		id: 'what-the-agent-can-do',
		label: 'What the agent can do',
		depth: 0,
	},
	cursor: {
		id: 'cursor',
		label: 'Cursor',
		depth: 0,
	},
	claude: {
		id: 'claude-code',
		label: 'Claude Code',
		depth: 0,
	},
	codex: {
		id: 'codex',
		label: 'Codex',
		depth: 0,
	},
	opencode: {
		id: 'opencode',
		label: 'OpenCode',
		depth: 0,
	},
	antigravity: {
		id: 'antigravity',
		label: 'Antigravity',
		depth: 0,
	},
	other: {
		id: 'other-clients',
		label: 'Other clients',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SELF_HOST_SECTIONS = {
	beforeYouStart: {
		id: 'before-you-start',
		label: 'Before you start',
		depth: 0,
	},
	responsibilities: {
		id: 'your-responsibilities-when-self-hosting',
		label: 'Your responsibilities when self-hosting',
		depth: 0,
	},
	downloadAndConfigure: {
		id: 'download-and-configure-rasputin',
		label: '1. Download and configure Rasputin',
		depth: 0,
	},
	setUpHttps: {
		id: 'set-up-https',
		label: '2. Set up HTTPS',
		depth: 0,
	},
	createGithubApp: {
		id: 'create-your-github-app',
		label: '3. Create your GitHub App',
		depth: 0,
	},
	startAndCreateAccount: {
		id: 'start-rasputin-and-create-your-account',
		label: '4. Start Rasputin and create your account',
		depth: 0,
	},
	sendFirstTelemetry: {
		id: 'send-your-first-telemetry',
		label: '5. Send your first telemetry',
		depth: 0,
	},
	upgrade: {
		id: 'upgrade',
		label: 'Upgrade',
		depth: 0,
	},
	contact: {
		id: 'contact',
		label: 'Contact',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const INSTALLATION_SECTIONS = {
	installThePackage: {
		id: 'install-the-package',
		label: 'Install the package',
		depth: 0,
	},
	setYourRelease: {
		id: 'set-your-release',
		label: 'Set your release',
		depth: 0,
	},
	createYourClient: {
		id: 'create-your-client',
		label: 'Create your client',
		depth: 0,
	},
	thatsIt: {
		id: 'thats-it',
		label: "That's it",
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const BASIC_USAGE_SECTIONS = {
	captureExceptions: {
		id: 'capture-exceptions',
		label: 'Capture exceptions',
		depth: 0,
	},
	sendPendingEvents: {
		id: 'send-pending-events',
		label: 'Send pending events before exit',
		depth: 0,
	},
	clientOptions: {
		id: 'client-options',
		label: 'Client options',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const RELEASE_SETUP_SECTIONS = {
	platformVariables: {
		id: 'platform-variables',
		label: 'Platform variables',
		depth: 0,
	},
	manualConfiguration: {
		id: 'manual-configuration',
		label: 'Manual configuration',
		depth: 0,
	},
	flyIoExample: {
		id: 'fly-io-example',
		label: 'Example with Fly.io',
		depth: 0,
	},
	deployingFromYourMachine: {
		id: 'deploying-from-your-machine',
		label: 'Deploying from your machine',
		depth: 1,
	},
	deployingWithGitHubActions: {
		id: 'deploying-with-github-actions',
		label: 'Deploying with GitHub Actions',
		depth: 1,
	},
} as const satisfies Record<string, DocumentationSection>;

export const RUNTIME_RECORDER_OVERVIEW_SECTIONS = {
	howItWorks: {
		id: 'how-it-works',
		label: 'How it works',
		depth: 0,
	},
	twoSteps: {
		id: 'two-steps',
		label: 'What you need to set up',
		depth: 0,
	},
	whereToGo: {
		id: 'where-to-go',
		label: 'Where to go next',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const RUNTIME_RECORDER_SETUP_SECTIONS = {
	automaticInstrumentation: {
		id: 'enable-automatic-instrumentation',
		label: 'Enable automatic instrumentation',
		depth: 0,
	},
	compiledJavaScript: {
		id: 'instrument-compiled-javascript',
		label: 'Compiled JavaScript',
		depth: 1,
	},
	runningTypeScriptDirectly: {
		id: 'instrument-typescript-directly',
		label: 'Running TypeScript directly',
		depth: 1,
	},
	executions: {
		id: 'executions',
		label: 'Executions',
		depth: 0,
	},
	httpRequests: {
		id: 'http-requests',
		label: 'HTTP requests',
		depth: 1,
	},
	backgroundJobs: {
		id: 'background-jobs',
		label: 'Background jobs',
		depth: 1,
	},
	executionLifecycle: {
		id: 'execution-lifecycle',
		label: 'Errors, finish, and flush',
		depth: 1,
	},
	manualInstrumentation: {
		id: 'manual-instrumentation',
		label: 'Manual instrumentation',
		depth: 0,
	},
	adaptiveMode: {
		id: 'adaptive-mode',
		label: 'Adaptive mode',
		depth: 0,
	},
	recorderConfiguration: {
		id: 'recorder-configuration',
		label: 'Configuration',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const RUNTIME_RECORDER_COMPATIBILITY_SECTIONS = {
	runtimeSupport: {
		id: 'runtime-support',
		label: 'Where auto-instrumentation works',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SVELTEKIT_INSTALLATION_SECTIONS = {
	installThePackage: {
		id: 'install-the-package',
		label: 'Install the package',
		depth: 0,
	},
	addTheVitePlugin: {
		id: 'add-the-vite-plugin',
		label: 'Add the Vite plugin',
		depth: 0,
	},
	addHooks: {
		id: 'add-hooks',
		label: 'Add server hooks',
		depth: 0,
	},
	thatsIt: {
		id: 'thats-it',
		label: "That's it",
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SVELTEKIT_USAGE_SECTIONS = {
	unexpectedErrors: {
		id: 'unexpected-errors',
		label: 'Unexpected errors',
		depth: 0,
	},
	captureExceptions: {
		id: 'capture-exceptions',
		label: 'Capture exceptions',
		depth: 0,
	},
	sendPendingEvents: {
		id: 'send-pending-events',
		label: 'Send pending events before exit',
		depth: 0,
	},
	serverOptions: {
		id: 'server-options',
		label: 'Server options',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS = {
	automaticInstrumentation: {
		id: 'enable-automatic-instrumentation',
		label: 'Enable automatic instrumentation',
		depth: 0,
	},
	recorderConfiguration: {
		id: 'recorder-configuration',
		label: 'Configuration',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SECURITY_OVERVIEW_SECTIONS = {
	inThisSection: {
		id: 'in-this-section',
		label: 'In this section',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SECURITY_DATA_HANDLING_SECTIONS = {
	encryption: {
		id: 'encryption',
		label: 'Encryption',
		depth: 0,
	},
	howYourDataIsUsed: {
		id: 'how-your-data-is-used',
		label: 'How your data is used',
		depth: 0,
	},
	languageModels: {
		id: 'language-models',
		label: 'Language models',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SECURITY_REDACTION_SECTIONS = {
	automaticRedaction: {
		id: 'automatic-redaction',
		label: 'What we redact automatically',
		depth: 0,
	},
	redactKeys: {
		id: 'redact-keys',
		label: 'Hide extra fields',
		depth: 0,
	},
	skipFiles: {
		id: 'skip-files',
		label: 'Skip files and functions',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;

export const SECURITY_COMPLIANCE_SECTIONS = {
	privacy: {
		id: 'privacy',
		label: 'Privacy',
		depth: 0,
	},
	subprocessors: {
		id: 'subprocessors',
		label: 'Subprocessors',
		depth: 0,
	},
} as const satisfies Record<string, DocumentationSection>;
