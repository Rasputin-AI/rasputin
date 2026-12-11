import { publicSiteUrl } from '$lib/pages/docs/lib/public-site-url';
import { ROUTES } from '~core/constants';
import type { RepoScanPage } from '~core/data-types';
import { type ScanApp, technologyName } from './describe-scan';

type Setup = NonNullable<ScanApp['setup']>;

type Versioned = { name: string; version: string | null };

const describeVersioned = ({ name, version }: Versioned): string => {
	const label = technologyName(name);

	if (!version) {
		return label;
	}

	return `${label} ${version}`;
};

const describeBuild = (build: NonNullable<ScanApp['build']>['value']): string => {
	const descriptions = {
		source: 'none, the source runs as written',
		unbundled: `compiled with ${build.tool}, one output file per source file`,
		bundled: `bundled with ${build.tool}`,
	};

	return descriptions[build.output];
};

const factLines = (app: ScanApp): string[] => {
	const lines: string[] = [];

	if (app.runtime) {
		lines.push(`Runtime: ${describeVersioned(app.runtime.value)}`);
	}

	for (const framework of app.frameworks) {
		lines.push(`Framework: ${describeVersioned(framework.value)}`);
	}

	if (app.build) {
		lines.push(`Build: ${describeBuild(app.build.value)}`);
	}

	if (app.startCommand) {
		lines.push(`Production start command: ${app.startCommand.value}`);
	}

	return lines;
};

const methodInstruction = (app: ScanApp, setup: Setup): string => {
	const sdk = `@rasputin-ai/${setup.integration}`;
	const tool = app.build?.value.tool;
	const sourceMaps = 'Keep source maps on and ship the .js.map files with the build.';
	const keys =
		'Pass the same release and projectApiKey as RasputinInit, from RASPUTIN_RELEASE and RASPUTIN_PROJECT_API_KEY.';

	const instructions: Record<Setup['method'], string> = {
		bundler_plugin: `Add rasputin() from ${sdk}/bundler to the ${tool} plugins. ${keys} ${sourceMaps}`,
		esbuild_plugin: `Add rasputin() from ${sdk}/esbuild to the ${tool} plugins. ${keys} ${sourceMaps}`,
		vite_plugin: `Add the Rasputin Vite plugin from ${sdk} to the Vite config. ${keys}`,
		compiled_output: `Run rasputin-instrument on the compiled output right after the build. Have the compiler write .js.map files next to it.`,
		node_preload: `Start the service with node --import ${sdk}/instrument/node.`,
		bun_preload: `Start the service with bun --preload ${sdk}/instrument/bun.`,
	};

	return instructions[setup.method];
};

const bulletList = (title: string, items: string[]): string =>
	[title, ...items.map((item) => `- ${item}`)].join('\n');

/** A prompt for a coding agent that sets up Rasputin in this one app. */
export const buildSetupPrompt = (scan: RepoScanPage, app: ScanApp, setup: Setup): string => {
	const signUpUrl = publicSiteUrl(`${ROUTES.web.auth}?mode=sign-up`);
	const guideUrl = publicSiteUrl(ROUTES.web.agentOnboarding);
	const commit = scan.commit_sha.slice(0, 7);

	const sections = [
		`Set up Rasputin for one service in this repository: ${app.name} (${app.path}). Configure only this service and leave every other service alone. The service is already chosen, so do not ask which one.`,
		bulletList(
			`A scan of ${scan.repository} at commit ${commit} found this. Check it against the code before you change anything.`,
			factLines(app),
		),
		bulletList('How to instrument it:', [methodInstruction(app, setup)]),
	];

	if (app.agentNotes.length > 0) {
		sections.push(bulletList('Notes for this service:', app.agentNotes));
	}

	sections.push(
		`Rasputin needs a project DSN (RASPUTIN_DSN), a project API key (RASPUTIN_PROJECT_API_KEY) and a release (RASPUTIN_RELEASE, the full Git commit SHA of the code being built). If you do not have them, ask me. I get them by creating a project at ${signUpUrl}. Never hardcode them or commit them, and keep the project API key out of frontend code.`,
		`For the install, release and instrumentation steps, read and follow ${guideUrl}. If it disagrees with the facts above, trust the repository and tell me.`,
	);

	return sections.join('\n\n');
};
