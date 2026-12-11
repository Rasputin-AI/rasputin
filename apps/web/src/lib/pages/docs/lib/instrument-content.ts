import type { DocsServerPlatform } from './docs-platform';
import { derivePackageName } from './installation-package-managers';

const pluginCall = (indent: string, release: string) => `rasputin({
${indent}  release: ${release},
${indent}  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY,
${indent}})`;

export const deriveViteExample = (platform: DocsServerPlatform) => `// vite.config.ts
import { defineConfig } from 'vite';
import { rasputin } from '${derivePackageName(platform)}/bundler';

export default defineConfig({
  build: { ssr: 'src/app.ts' }, // Your server entry
  plugins: [
    ${pluginCall('    ', 'process.env.RASPUTIN_RELEASE!')},
  ],
});`;

export const deriveEsbuildExample = (
	platform: DocsServerPlatform,
) => `// build.mjs: add the plugin to your existing build
import { build } from 'esbuild';
import { rasputin } from '${derivePackageName(platform)}/esbuild';

await build({
  entryPoints: ['src/app.ts'],
  outdir: 'dist',
  bundle: true,
  platform: 'node', // Browser builds are left alone.
  plugins: [
    ${pluginCall('    ', 'process.env.RASPUTIN_RELEASE')},
  ],
});`;

export const deriveTsupExample = (platform: DocsServerPlatform) => `// tsup.config.ts
import { defineConfig } from 'tsup';
import { rasputin } from '${derivePackageName(platform)}/esbuild';

export default defineConfig({
  entry: ['src/app.ts'],
  sourcemap: true, // Required
  noExternal: ['@your-org/shared'], // Your workspace packages
  esbuildPlugins: [
    ${pluginCall('    ', 'process.env.RASPUTIN_RELEASE!')},
  ],
});`;

export const compiledScripts = `{
  "scripts": {
    "build": "tsc && rasputin-instrument dist",
    "start": "node dist/app.js"
  }
}`;

export const deriveNoBuildScripts = (platform: DocsServerPlatform) => {
	const packageName = derivePackageName(platform);

	return `{
  "scripts": {
    "start:bun": "bun --preload ${packageName}/instrument/bun src/app.ts",
    "start:node": "node --import ${packageName}/instrument/node src/app.js"
  }
}`;
};
