export const ignoredFileExample = `// @rasputin-ignore-file

import type { Page } from 'playwright';

export const readTitle = (page: Page) => page.evaluate(() => document.title);`;

export const runtimeRows = [
	{ name: 'Node.js 22.15 or newer', support: 'Supported (22 and 24 LTS)' },
	{ name: 'Bun 1.3 or newer', support: 'Supported' },
	{
		name: 'Serverless and edge: Lambda, Vercel, Netlify, Cloudflare Workers, Deno',
		support: 'Not supported',
	},
];

export const frameworkRows = [
	{ name: 'Express 5', platform: 'express', packageName: '@rasputin-ai/express' },
	{ name: 'Fastify 5.12.8 or newer', platform: 'fastify', packageName: '@rasputin-ai/fastify' },
	{ name: 'Hono 4.8 or newer', platform: 'hono', packageName: '@rasputin-ai/hono' },
	{ name: 'Koa 2 or 3', platform: 'koa', packageName: '@rasputin-ai/koa' },
	{ name: 'Elysia 1.4 or newer', platform: 'elysia', packageName: '@rasputin-ai/elysia' },
	{
		name: 'SvelteKit 2 with adapter-node',
		platform: 'sveltekit',
		packageName: '@rasputin-ai/sveltekit',
	},
	{ name: 'Anything else', platform: 'node', packageName: '@rasputin-ai/node' },
] as const;

/** `anchor` is the section of "Instrument your code" that sets that build up. */
export const buildRows = [
	{
		name: 'Bundled with Vite (SSR), Rolldown, tsdown, or Rollup',
		support: 'Bundler plugin',
		anchor: 'bundler-plugin',
	},
	{ name: 'Bundled with esbuild or tsup', support: 'esbuild plugin', anchor: 'esbuild-plugin' },
	{
		name: 'Compiled with tsc, one output file per source file',
		support: 'rasputin-instrument',
		anchor: 'instrument-compiled-javascript',
	},
	{
		name: 'Run by Bun without a build (.ts or .js)',
		support: '--preload',
		anchor: 'instrument-typescript-directly',
	},
	{
		name: 'Run by Node.js without a build (.js only)',
		support: '--import',
		anchor: 'instrument-typescript-directly',
	},
	{ name: 'webpack, Next.js, bun build', support: 'Not supported' },
	{ name: "tsx, custom Node loaders, Node's built-in TypeScript", support: 'Not supported' },
];
