/**
 * Rasputin's support rules. This is the only place a verdict is decided; facts never carry one.
 * Keep in step with the auto-instrumentation support docs and the SDK adapters' peer ranges.
 */
import type { RepoScanReport } from '../../packages/~db/schemas/repo-scan-schema';
import type { AppFacts } from './facts-schema';

type ReportApp = RepoScanReport['apps'][number];
type Finding = ReportApp['findings'][number];
type Setup = NonNullable<ReportApp['setup']>;

/** `unknowns` are facts a verdict depends on that the scan does not have. */
type Notes = { blockers: string[]; unknowns: string[]; caveats: string[] };

const ADAPTERS = [
	{ integration: 'express', range: '>=5.0.0 <6.0.0' },
	{ integration: 'fastify', range: '>=5.12.8 <6.0.0' },
	{ integration: 'hono', range: '>=4.8.0 <5.0.0' },
	{ integration: 'elysia', range: '>=1.4.0 <2.0.0' },
] as const;

const FRAMEWORKS_WITHOUT_ADAPTER = ['remix', 'nestjs', 'koa'];

const TYPESCRIPT_LOADER =
	/(?<![\w./-])(tsx|ts-node|ts-node-dev|jiti)(?![\w./-])|--loader\b|--experimental-(strip|transform)-types|\.[cm]?tsx?(?!\w)/;

const findFramework = (app: AppFacts, name: string) =>
	app.frameworks.find((fact) => fact.value.name === name);

const usesSvelteKit = (app: AppFacts): boolean => findFramework(app, 'sveltekit') !== undefined;

/** Lowest version a declared range such as `^5.1.0` allows. */
const minimumVersion = (spec: string): string | undefined => {
	const [, major, minor = '0', patch = '0'] =
		spec.match(/^[\^~>=v\s]*(\d+)(?:\.(\d+))?(?:\.(\d+))?/) ?? [];

	if (major === undefined) {
		return undefined;
	}

	return `${major}.${minor}.${patch}`;
};

const checkNodeVersion = (version: string | null, notes: Notes): void => {
	const [, major, minor] = version?.match(/^v?(\d+)(?:\.(\d+))?/) ?? [];

	if (major === undefined) {
		notes.unknowns.push('the Node.js version');
		return;
	}

	const olderThanMinimum = Number(major) < 22 || (Number(major) === 22 && Number(minor ?? 15) < 15);

	if (olderThanMinimum) {
		notes.blockers.push(`Node.js ${version} is older than the 22.15 minimum.`);
		return;
	}

	if (Number(major) === 22 && minor === undefined) {
		notes.caveats.push('Node.js 22 must be 22.15 or newer.');
	}
};

const checkRuntime = (app: AppFacts, notes: Notes): void => {
	const runtime = app.runtime?.value;

	if (!runtime) {
		notes.unknowns.push('which runtime and version production uses');
		return;
	}

	if (runtime.name === 'deno' || runtime.name === 'edge') {
		notes.blockers.push('Deno and edge runtimes are not supported.');
		return;
	}

	if (runtime.name === 'node') {
		checkNodeVersion(runtime.version, notes);
	}
};

const checkDeployment = (app: AppFacts, notes: Notes): void => {
	if (!app.deployment) {
		notes.unknowns.push('whether production is a long-running process');
		return;
	}

	if (app.deployment.value === 'serverless') {
		notes.blockers.push(
			'Serverless deployments are not supported. Rasputin needs a long-running process.',
		);
	}
};

const checkBuild = (app: AppFacts, notes: Notes): void => {
	if (findFramework(app, 'next')) {
		notes.blockers.push('Next.js is not supported.');
		return;
	}

	if (!app.build) {
		notes.unknowns.push('how the production build is produced');
		return;
	}

	const { tool, output } = app.build.value;

	if (output === 'bundled' && !usesSvelteKit(app)) {
		notes.blockers.push(
			`The production build (${tool}) is bundled. Only SvelteKit bundles are supported.`,
		);
	}
};

const checkSvelteVersion = (app: AppFacts, notes: Notes): void => {
	const version = findFramework(app, 'svelte')?.value.version;

	if (!usesSvelteKit(app) || !version) {
		return;
	}

	const major = Number(minimumVersion(version)?.split('.')[0]);

	if (major < 5) {
		notes.blockers.push(`The SvelteKit SDK needs Svelte 5 or newer; this app declares ${version}.`);
	}
};

const checkTypeScriptLoading = (app: AppFacts, hasTypeScript: boolean, notes: Notes): void => {
	if (!app.startCommand) {
		notes.unknowns.push('the production start command');
		return;
	}

	// SvelteKit is instrumented at build time and Bun loads TypeScript itself.
	if (app.runtime?.value.name !== 'node' || usesSvelteKit(app)) {
		return;
	}

	const usesLoader = TYPESCRIPT_LOADER.test(app.startCommand.value);
	const runsTypeScriptSource = app.build?.value.output === 'source' && hasTypeScript;

	if (usesLoader || runsTypeScriptSource) {
		notes.blockers.push(
			'Node.js running TypeScript directly or through a loader is not supported.',
		);
	}
};

/** Picks the SDK package, falling back to the plain Node.js SDK when no adapter fits. */
const chooseIntegration = (app: AppFacts, notes: Notes): Setup['integration'] => {
	if (usesSvelteKit(app)) {
		return 'sveltekit';
	}

	for (const { integration, range } of ADAPTERS) {
		const framework = findFramework(app, integration);

		if (!framework) {
			continue;
		}

		const { version } = framework.value;
		const minimum = version && minimumVersion(version);

		if (minimum && Bun.semver.satisfies(minimum, range)) {
			return integration;
		}

		notes.caveats.push(
			`The ${integration} adapter needs ${range}; this app declares ${version ?? 'an unknown version'}. Use @rasputin-ai/node and scope executions manually.`,
		);
	}

	return 'node';
};

const noteMissingAdapters = (app: AppFacts, notes: Notes): void => {
	for (const name of FRAMEWORKS_WITHOUT_ADAPTER) {
		if (findFramework(app, name)) {
			notes.caveats.push(`There is no ${name} adapter, so executions are scoped manually.`);
		}
	}
};

const chooseMethod = (app: AppFacts): Setup['method'] => {
	if (usesSvelteKit(app)) {
		return 'vite_plugin';
	}

	if (app.build?.value.output === 'unbundled') {
		return 'compiled_output';
	}

	if (app.runtime?.value.name === 'bun') {
		return 'bun_preload';
	}

	return 'node_preload';
};

const decideVerdict = (notes: Notes): ReportApp['verdict'] => {
	if (notes.blockers.length > 0) {
		return 'not_supported';
	}

	if (notes.unknowns.length > 0) {
		return 'unclear';
	}

	return 'supported';
};

const toFindings = (notes: Notes): Finding[] => {
	const blockers = notes.blockers.map((message) => ({ severity: 'blocker' as const, message }));

	const unknowns = notes.unknowns.map((what) => ({
		severity: 'caveat' as const,
		message: `The scan could not determine ${what}.`,
	}));

	const caveats = notes.caveats.map((message) => ({ severity: 'caveat' as const, message }));

	return [...blockers, ...unknowns, ...caveats];
};

export const assessApp = (app: AppFacts, options: { hasTypeScript: boolean }) => {
	const notes: Notes = { blockers: [], unknowns: [], caveats: [] };

	checkRuntime(app, notes);
	checkDeployment(app, notes);
	checkBuild(app, notes);
	checkSvelteVersion(app, notes);
	checkTypeScriptLoading(app, options.hasTypeScript, notes);

	const integration = chooseIntegration(app, notes);
	noteMissingAdapters(app, notes);

	const verdict = decideVerdict(notes);
	let setup: Setup | null = null;

	if (verdict === 'supported') {
		setup = { integration, method: chooseMethod(app) };
	}

	if (setup?.method === 'compiled_output') {
		notes.caveats.push('Keep the .js.map files next to the output.');
	}

	notes.caveats.push(...app.caveats);

	return { verdict, findings: toFindings(notes), setup };
};
