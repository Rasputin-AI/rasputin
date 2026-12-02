import { rasputin } from '@rasputin-ai/sveltekit/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, searchForWorkspaceRoot } from 'vite';

export default defineConfig(({ command }) => ({
	plugins: [
		rasputin({
			release: process.env.RASPUTIN_RELEASE ?? '',
			projectApiKey: process.env.RASPUTIN_PROJECT_API_SVELTEKIT_KEY,
			enabled: command === 'build' && Boolean(process.env.RASPUTIN_RELEASE),
		}),
		tailwindcss(),
		sveltekit(),
	],
	server: {
		fs: {
			// SvelteKit replaces Vite's workspace-root allow list; ~ui lives in packages/.
			allow: [searchForWorkspaceRoot(process.cwd())],
		},
		watch: {
			ignored: ['**/.build/**', '**/.svelte-kit/**'],
		},
	},
}));
