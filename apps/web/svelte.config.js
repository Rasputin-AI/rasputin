import path from 'node:path';
import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const stripNodeModuleTypes = vitePreprocess({ script: true, style: false });

const nodeModulePackagesNeedingTypeStrip = ['/node_modules/layerchart/'];

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
	},
	// Vite 8 scans .svelte as JS; some deps ship TS in those files (optional params fail to parse).
	// This preprocess strips the TS types from those files to avoid a runtime error.
	preprocess: {
		name: 'strip-node-module-types',
		async script(options) {
			const filename = options.filename?.replaceAll('\\', '/') ?? '';
			if (!nodeModulePackagesNeedingTypeStrip.some((segment) => filename.includes(segment))) {
				return;
			}

			return stripNodeModuleTypes.script?.(options);
		},
	},
	kit: {
		adapter: adapter({ out: '.build' }),
		// PostHog session replay reconstructs pages from asset URLs; relative SSR paths break playback.
		paths: {
			relative: false,
		},
		alias: {
			'~ui/styles': path.resolve(import.meta.dirname, '../../packages/~ui/src/styles'),
			'~ui/lib': path.resolve(import.meta.dirname, '../../packages/~ui/src/lib'),
		},
	},
};

export default config;
