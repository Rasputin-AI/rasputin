export const sveltekitPackageName = '@rasputin-ai/sveltekit';

export const sveltekitVitePluginExample = `import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { rasputin } from '@rasputin-ai/sveltekit/vite';

export default defineConfig(({ command }) => ({
  plugins: [
    rasputin({
      enabled: command === 'build',
      release: process.env.RASPUTIN_RELEASE!,
      projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY,
    }),
    sveltekit(),
  ],
}));`;

export const sveltekitServerHooksExample = `import { rasputinServerHooks } from '@rasputin-ai/sveltekit';
import { node } from '@rasputin-ai/sveltekit/runtime/node';
import { building } from '$app/environment';

const server = node({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  release: process.env.RASPUTIN_RELEASE!,
  environment: 'production',
});

const rasputin = rasputinServerHooks({
  server,
  building,
});

export const init = rasputin.init;
export const handle = rasputin.handle;
export const handleError = rasputin.handleError;`;
