import { expect, test } from 'bun:test';
import { ROUTES } from '~core/constants';
import { listSitemapPaths } from './list-sitemap-paths';

test('lists marketing, docs, and published blog urls without dashboard paths', () => {
	const paths = listSitemapPaths(['introducing-rasputin']);

	expect(paths).toContain(ROUTES.web.root);
	expect(paths).toContain(ROUTES.web.pricing);
	expect(paths).toContain(ROUTES.web.privacyPolicy);
	expect(paths).toContain(ROUTES.web.termsOfService);
	expect(paths).toContain(ROUTES.web.blog);
	expect(paths).toContain(ROUTES.web.blogPost('introducing-rasputin'));
	expect(paths).toContain(ROUTES.web.documentation.root);
	expect(paths).toContain(ROUTES.web.documentation.mcp);
	expect(paths).toContain(ROUTES.web.documentation.selfHost);
	expect(paths).toContain(ROUTES.web.documentation.sdks.root);
	expect(paths).toContain(ROUTES.web.documentation.sdks.node.installation);
	expect(paths).toContain(ROUTES.web.documentation.sdks.express.installation);
	expect(paths).toContain(ROUTES.web.documentation.sdks.fastify.installation);
	expect(paths).toContain(ROUTES.web.documentation.sdks.hono.installation);
	expect(paths).toContain(ROUTES.web.documentation.sdks.koa.installation);
	expect(paths).toContain(ROUTES.web.documentation.sdks.compatibility);
	expect(paths).toContain(ROUTES.web.documentation.sdks.sveltekit.runtimeRecorder.executions);
	expect(paths.some((path) => path.startsWith('/docs/sdks/browser'))).toBe(false);
	expect(paths.some((path) => path.startsWith(ROUTES.web.dashboard.root))).toBe(false);
	expect(paths).not.toContain(ROUTES.web.auth);
	expect(paths).not.toContain(ROUTES.web.agentOnboarding);
	expect(paths.some((path) => path.endsWith('.md'))).toBe(false);
	expect(paths).toEqual([...paths].sort((left, right) => left.localeCompare(right)));
});
