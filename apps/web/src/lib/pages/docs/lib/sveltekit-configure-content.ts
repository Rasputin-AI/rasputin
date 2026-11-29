export const sveltekitVitePluginReleaseExample = `import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { rasputin } from '@rasputin-ai/sveltekit/vite';

export default defineConfig(({ command }) => ({
  plugins: [
    rasputin({
      enabled: command === 'build',
      release: process.env.VERCEL_GIT_COMMIT_SHA!,
      projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY,
    }),
    sveltekit(),
  ],
}));`;

export const sveltekitServerReleaseExample = `node({
  dsn: process.env.RASPUTIN_DSN!,
  projectApiKey: process.env.RASPUTIN_PROJECT_API_KEY!,
  environment: 'production',
  release: process.env.VERCEL_GIT_COMMIT_SHA!,
});`;

export const sveltekitManualReleaseExample = `RASPUTIN_RELEASE=fa1eade47b73733d6312d5abfad33ce9e4068081`;

export const sveltekitFlyDeployFromMachine =
	'fly deploy --build-arg RASPUTIN_RELEASE="$(git rev-parse HEAD)" --env RASPUTIN_RELEASE="$(git rev-parse HEAD)"';

export const sveltekitFlyDeployFromGitHub = `- name: Deploy
  run: flyctl deploy --build-arg RASPUTIN_RELEASE="$GITHUB_SHA" --env RASPUTIN_RELEASE="$GITHUB_SHA"`;

export const sveltekitFlyDockerfileRelease = `ARG RASPUTIN_RELEASE
ENV RASPUTIN_RELEASE=$RASPUTIN_RELEASE
RUN npm run build`;
