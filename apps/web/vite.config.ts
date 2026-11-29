import { rasputin } from '@rasputin-ai/sveltekit/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
	plugins: [
		rasputin({
			release: process.env.RASPUTIN_RELEASE!,
			projectApiKey: process.env.RASPUTIN_PROJECT_API_SVELTEKIT_KEY,
			enabled: command === 'build',
		}),
		tailwindcss(),
		sveltekit(),
	],
	server: {
		watch: {
			ignored: ['**/.build/**', '**/.svelte-kit/**'],
		},
	},
}));
