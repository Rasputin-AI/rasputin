import type { DocsPlatform, DocsServerPlatform } from './docs-platform';
import { getDocsTrackSdkLabel } from './docs-platform';

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

export const packageManagers: { id: PackageManager; label: string; command: string }[] = [
	{ id: 'npm', label: 'npm', command: 'npm install' },
	{ id: 'pnpm', label: 'pnpm', command: 'pnpm add' },
	{ id: 'yarn', label: 'yarn', command: 'yarn add' },
	{ id: 'bun', label: 'bun', command: 'bun add' },
];

export const derivePackageName = (platform: DocsServerPlatform) => {
	if (platform === 'elysia') return '@rasputin-ai/elysia';
	if (platform === 'express') return '@rasputin-ai/express';
	if (platform === 'fastify') return '@rasputin-ai/fastify';
	if (platform === 'hono') return '@rasputin-ai/hono';
	if (platform === 'koa') return '@rasputin-ai/koa';
	return '@rasputin-ai/node';
};

export const deriveIntegrationLabel = (platform: DocsPlatform) => {
	return getDocsTrackSdkLabel(platform);
};
