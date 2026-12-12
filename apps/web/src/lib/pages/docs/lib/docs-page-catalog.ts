import type { Component } from 'svelte';
import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
import { ROUTES } from '~core/constants';
import BasicUsagePage from '../ui/basic-usage.svelte';
import CompatibilityPage from '../ui/compatibility.svelte';
import InstallationPage from '../ui/installation.svelte';
import McpPage from '../ui/mcp.svelte';
import ReleaseSetupPage from '../ui/release-setup.svelte';
import RuntimeRecorderPage from '../ui/runtime-recorder.svelte';
import RuntimeRecorderConfigurationPage from '../ui/runtime-recorder-configuration.svelte';
import RuntimeRecorderExecutionsPage from '../ui/runtime-recorder-executions.svelte';
import RuntimeRecorderInstrumentPage from '../ui/runtime-recorder-instrument.svelte';
import SdksPage from '../ui/sdks.svelte';
import SecurityPage from '../ui/security.svelte';
import SecurityCompliancePage from '../ui/security-compliance.svelte';
import SecurityDataHandlingPage from '../ui/security-data-handling.svelte';
import SecurityRedactionPage from '../ui/security-redaction.svelte';
import SelfHostPage from '../ui/self-host.svelte';
import SveltekitConfigureReleasesPage from '../ui/sveltekit-configure-releases.svelte';
import SveltekitInstallationPage from '../ui/sveltekit-installation.svelte';
import SveltekitRuntimeRecorderPage from '../ui/sveltekit-runtime-recorder.svelte';
import SveltekitRuntimeRecorderExecutionsPage from '../ui/sveltekit-runtime-recorder-executions.svelte';
import SveltekitUsagePage from '../ui/sveltekit-usage.svelte';
import WelcomePage from '../ui/welcome.svelte';
import type { DocsArea, DocsPageRole, DocsPlatform, DocsServerPlatform } from './docs-platform';
import { getDocsPath } from './docs-platform';
import {
	BASIC_USAGE_SECTIONS,
	COMPATIBILITY_SECTIONS,
	CONFIGURATION_SECTIONS,
	type DocumentationSection,
	EXECUTIONS_SECTIONS,
	INSTALLATION_SECTIONS,
	INSTRUMENT_SECTIONS,
	MCP_SECTIONS,
	RELEASE_SETUP_SECTIONS,
	RUNTIME_RECORDER_OVERVIEW_SECTIONS,
	SDKS_SECTIONS,
	SECURITY_COMPLIANCE_SECTIONS,
	SECURITY_DATA_HANDLING_SECTIONS,
	SECURITY_OVERVIEW_SECTIONS,
	SECURITY_REDACTION_SECTIONS,
	SELF_HOST_SECTIONS,
	SVELTEKIT_INSTALLATION_SECTIONS,
	SVELTEKIT_USAGE_SECTIONS,
} from './documentation-page-toc';

export type DocsNavSectionId = 'getting-started' | 'runtime-recorder' | 'security';

type DocsPage = {
	path: string;
	area: DocsArea;
	platform?: DocsPlatform;
	role: DocsPageRole;
	nav?: { sectionId: DocsNavSectionId; label: string };
	toc: DocumentationSection[];
	component: Component;
};

type ServerPageDefinition = {
	role: Exclude<DocsPageRole, 'welcome' | 'configureBuilds'>;
	nav: DocsPage['nav'];
	toc: DocumentationSection[];
	component: Component;
};

const SERVER_PAGE_DEFINITIONS: ServerPageDefinition[] = [
	{
		role: 'installation',
		nav: { sectionId: 'getting-started', label: 'Installation' },
		toc: [
			INSTALLATION_SECTIONS.installThePackage,
			INSTALLATION_SECTIONS.setYourRelease,
			INSTALLATION_SECTIONS.createYourClient,
			INSTALLATION_SECTIONS.thatsIt,
		],
		component: InstallationPage,
	},
	{
		role: 'configureReleases',
		nav: { sectionId: 'getting-started', label: 'Configure releases' },
		toc: [
			RELEASE_SETUP_SECTIONS.platformVariables,
			RELEASE_SETUP_SECTIONS.manualConfiguration,
			RELEASE_SETUP_SECTIONS.flyIoExample,
			RELEASE_SETUP_SECTIONS.deployingFromYourMachine,
			RELEASE_SETUP_SECTIONS.deployingWithGitHubActions,
		],
		component: ReleaseSetupPage,
	},
	{
		role: 'usage',
		nav: { sectionId: 'getting-started', label: 'Capture & report errors' },
		toc: [
			BASIC_USAGE_SECTIONS.captureExceptions,
			BASIC_USAGE_SECTIONS.sendPendingEvents,
			BASIC_USAGE_SECTIONS.clientOptions,
		],
		component: BasicUsagePage,
	},
	{
		role: 'runtimeRecorderOverview',
		nav: { sectionId: 'runtime-recorder', label: 'Overview' },
		toc: [
			RUNTIME_RECORDER_OVERVIEW_SECTIONS.howItWorks,
			RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps,
		],
		component: RuntimeRecorderPage,
	},
	{
		role: 'runtimeRecorderSetup',
		nav: { sectionId: 'runtime-recorder', label: 'Instrument your code' },
		toc: [
			INSTRUMENT_SECTIONS.bundled,
			INSTRUMENT_SECTIONS.rolldownAndVite,
			INSTRUMENT_SECTIONS.esbuildAndTsup,
			INSTRUMENT_SECTIONS.compiledJavaScript,
			INSTRUMENT_SECTIONS.noBuildStep,
		],
		component: RuntimeRecorderInstrumentPage,
	},
	{
		role: 'runtimeRecorderExecutions',
		nav: { sectionId: 'runtime-recorder', label: 'Executions' },
		toc: [
			EXECUTIONS_SECTIONS.kinds,
			EXECUTIONS_SECTIONS.httpRequests,
			EXECUTIONS_SECTIONS.backgroundJobs,
			EXECUTIONS_SECTIONS.executionLifecycle,
			EXECUTIONS_SECTIONS.manualInstrumentation,
		],
		component: RuntimeRecorderExecutionsPage,
	},
	{
		role: 'runtimeRecorderConfiguration',
		nav: { sectionId: 'runtime-recorder', label: 'Configuration' },
		toc: [
			CONFIGURATION_SECTIONS.adaptiveMode,
			CONFIGURATION_SECTIONS.recorderOptions,
			CONFIGURATION_SECTIONS.sensitiveData,
		],
		component: RuntimeRecorderConfigurationPage,
	},
];

const SECURITY_PAGE_DEFINITIONS: ServerPageDefinition[] = [
	{
		role: 'security',
		nav: { sectionId: 'security', label: 'Overview' },
		toc: [SECURITY_OVERVIEW_SECTIONS.inThisSection],
		component: SecurityPage,
	},
	{
		role: 'securityDataHandling',
		nav: { sectionId: 'security', label: 'Data handling' },
		toc: [
			SECURITY_DATA_HANDLING_SECTIONS.encryption,
			SECURITY_DATA_HANDLING_SECTIONS.howYourDataIsUsed,
			SECURITY_DATA_HANDLING_SECTIONS.languageModels,
		],
		component: SecurityDataHandlingPage,
	},
	{
		role: 'securityRedaction',
		nav: { sectionId: 'security', label: 'Redaction' },
		toc: [
			SECURITY_REDACTION_SECTIONS.automaticRedaction,
			SECURITY_REDACTION_SECTIONS.redactKeys,
			SECURITY_REDACTION_SECTIONS.skipFiles,
		],
		component: SecurityRedactionPage,
	},
	{
		role: 'securityCompliance',
		nav: { sectionId: 'security', label: 'Compliance' },
		toc: [SECURITY_COMPLIANCE_SECTIONS.privacy, SECURITY_COMPLIANCE_SECTIONS.subprocessors],
		component: SecurityCompliancePage,
	},
];

const SERVER_PLATFORMS: Array<DocsServerPlatform | 'bun'> = [
	'node',
	'bun',
	'elysia',
	'express',
	'fastify',
	'hono',
	'koa',
];

const SVELTEKIT_PAGE_DEFINITIONS: ServerPageDefinition[] = [
	{
		role: 'installation',
		nav: { sectionId: 'getting-started', label: 'Installation' },
		toc: [
			SVELTEKIT_INSTALLATION_SECTIONS.installThePackage,
			SVELTEKIT_INSTALLATION_SECTIONS.addTheVitePlugin,
			SVELTEKIT_INSTALLATION_SECTIONS.addHooks,
			SVELTEKIT_INSTALLATION_SECTIONS.thatsIt,
		],
		component: SveltekitInstallationPage,
	},
	{
		role: 'configureReleases',
		nav: { sectionId: 'getting-started', label: 'Configure releases' },
		toc: [
			RELEASE_SETUP_SECTIONS.platformVariables,
			RELEASE_SETUP_SECTIONS.manualConfiguration,
			RELEASE_SETUP_SECTIONS.flyIoExample,
			RELEASE_SETUP_SECTIONS.deployingFromYourMachine,
			RELEASE_SETUP_SECTIONS.deployingWithGitHubActions,
		],
		component: SveltekitConfigureReleasesPage,
	},
	{
		role: 'usage',
		nav: { sectionId: 'getting-started', label: 'Capture & report errors' },
		toc: [
			SVELTEKIT_USAGE_SECTIONS.unexpectedErrors,
			SVELTEKIT_USAGE_SECTIONS.captureExceptions,
			SVELTEKIT_USAGE_SECTIONS.sendPendingEvents,
			SVELTEKIT_USAGE_SECTIONS.serverOptions,
		],
		component: SveltekitUsagePage,
	},
	{
		role: 'runtimeRecorderOverview',
		nav: { sectionId: 'runtime-recorder', label: 'Overview' },
		toc: [
			RUNTIME_RECORDER_OVERVIEW_SECTIONS.howItWorks,
			RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps,
		],
		component: SveltekitRuntimeRecorderPage,
	},
	{
		role: 'runtimeRecorderExecutions',
		nav: { sectionId: 'runtime-recorder', label: 'Executions' },
		toc: [
			EXECUTIONS_SECTIONS.httpRequests,
			EXECUTIONS_SECTIONS.backgroundJobs,
			EXECUTIONS_SECTIONS.executionLifecycle,
		],
		component: SveltekitRuntimeRecorderExecutionsPage,
	},
	{
		role: 'runtimeRecorderConfiguration',
		nav: { sectionId: 'runtime-recorder', label: 'Configuration' },
		toc: [
			CONFIGURATION_SECTIONS.adaptiveMode,
			CONFIGURATION_SECTIONS.recorderOptions,
			CONFIGURATION_SECTIONS.sensitiveData,
		],
		component: RuntimeRecorderConfigurationPage,
	},
];

export const DOCS_PAGES: DocsPage[] = [
	{
		path: ROUTES.web.documentation.root,
		area: 'home',
		role: 'welcome',
		toc: [],
		component: WelcomePage,
	},
	{
		path: ROUTES.web.documentation.mcp,
		area: 'mcp',
		role: 'mcp',
		toc: [
			MCP_SECTIONS.whatTheAgentCanDo,
			MCP_SECTIONS.cursor,
			MCP_SECTIONS.claude,
			MCP_SECTIONS.codex,
			MCP_SECTIONS.opencode,
			MCP_SECTIONS.antigravity,
			MCP_SECTIONS.other,
		],
		component: McpPage,
	},
	{
		path: ROUTES.web.documentation.selfHost,
		area: 'self-host',
		role: 'selfHost',
		toc: [
			SELF_HOST_SECTIONS.beforeYouStart,
			SELF_HOST_SECTIONS.responsibilities,
			SELF_HOST_SECTIONS.downloadAndConfigure,
			SELF_HOST_SECTIONS.setUpHttps,
			SELF_HOST_SECTIONS.createGithubApp,
			SELF_HOST_SECTIONS.startAndCreateAccount,
			SELF_HOST_SECTIONS.sendFirstTelemetry,
			SELF_HOST_SECTIONS.upgrade,
			SELF_HOST_SECTIONS.contact,
		],
		component: SelfHostPage,
	},
	{
		path: ROUTES.web.documentation.sdks.root,
		area: 'sdks',
		role: 'sdks',
		toc: [SDKS_SECTIONS.chooseYourSDK],
		component: SdksPage,
	},
	...SERVER_PLATFORMS.flatMap((platform) =>
		[...SERVER_PAGE_DEFINITIONS, ...SECURITY_PAGE_DEFINITIONS].map((definition) => ({
			...definition,
			area: 'sdks' as const,
			platform,
			path: getDocsPath(platform, definition.role),
		})),
	),
	...[...SVELTEKIT_PAGE_DEFINITIONS, ...SECURITY_PAGE_DEFINITIONS].map((definition) => ({
		...definition,
		area: 'sdks' as const,
		platform: 'sveltekit' as const,
		path: getDocsPath('sveltekit', definition.role),
	})),
	// Shared by every SDK, and listed last so it closes the "Get Started" group in the sidebar.
	{
		path: ROUTES.web.documentation.sdks.compatibility,
		area: 'sdks',
		role: 'compatibility',
		nav: { sectionId: 'getting-started', label: 'Compatibility' },
		toc: [
			COMPATIBILITY_SECTIONS.runtimes,
			COMPATIBILITY_SECTIONS.frameworks,
			COMPATIBILITY_SECTIONS.builds,
			COMPATIBILITY_SECTIONS.knownLimitations,
			COMPATIBILITY_SECTIONS.copiedFunctions,
			COMPATIBILITY_SECTIONS.wrongNames,
			COMPATIBILITY_SECTIONS.missingNames,
		],
		component: CompatibilityPage,
	},
];

export const getDocsPage = (pathname: string): DocsPage | undefined => {
	const path = publicPagePathname(pathname);
	return DOCS_PAGES.find((docsPage) => docsPage.path === path);
};

export const getDocumentationToc = (pathname: string): DocumentationSection[] => {
	return getDocsPage(pathname)?.toc ?? [];
};
