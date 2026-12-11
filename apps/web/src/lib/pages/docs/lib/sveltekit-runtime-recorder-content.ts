export const sveltekitRecorderSupportNote =
	'Tested on SvelteKit 2 with adapter-node (Node 22.15+) as a long-running process. HTTP is scoped by rasputinServerHooks. Serverless adapters are not supported.';

export const sveltekitRuntimeSupportRows = [
	{
		environment: 'SvelteKit 2 with adapter-node on Node.js 22.15 or newer',
		support: 'Use @rasputin-ai/sveltekit/vite. Node 22 and 24 LTS.',
	},
	{
		environment: 'SvelteKit 2 with adapter-node, Vite dev server',
		support: 'Same Vite plugin instruments modules on load.',
	},
	{
		environment:
			'adapter-vercel, adapter-netlify, Cloudflare, and other serverless or edge adapters',
		support: 'Not supported. Use adapter-node on a long-running Node process.',
	},
	{
		environment: 'adapter-static and prerender-only builds',
		support: 'No server runtime during prerender.',
	},
];

export const sveltekitBackgroundJobScopeExample = `import type { ServerRuntime } from '@rasputin-ai/sveltekit';

export async function runSyncInvoices(server: ServerRuntime) {
  const scope = server.createRequestScope({
    method: 'JOB',
    route: 'sync-invoices',
  });

  try {
    await scope.run(async () => {
      await syncInvoices();
    });
  } catch (error) {
    const observation = scope.observeError(error);
    server.captureException(error, { observation });
  } finally {
    scope.finish();
  }
}`;

export const sveltekitAdaptiveModeConfigExample = `const server = node({
  // ...required options
  executionRecorder: {
    alwaysCaptureValues: true,
  },
});`;

export const sveltekitRecorderConfigExample = `const server = node({
  // ...required options
  executionRecorder: {
    dynamicFullCaptureDurationMs: 3_600_000,
    excludeSources: ['src/lib/logger/**'],
    redactKeys: ['customerEmail'],
    maxEventsPerExecution: 200,
  },
  dynamicDurationSampling: false, // Time every call, not just a sample
});`;
