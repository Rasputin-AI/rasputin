import { expect, test } from 'bun:test';
import { BILLING_PLANS, ROUTES } from '~core/constants';
import { serializePageJsonLdScript } from '../page-json-ld';

const origin = 'https://rasputinai.dev';

const jsonLdPayload = (script: string): string => {
	const prefix = '<script type="application/ld+json">';
	const suffix = '</script>';
	if (!script.startsWith(prefix) || !script.endsWith(suffix)) {
		throw new Error('expected a JSON-LD script tag');
	}

	return script.slice(prefix.length, -suffix.length);
};

test('homepage JSON-LD includes Organization, SoftwareApplication, and WebSite', () => {
	const script = serializePageJsonLdScript(ROUTES.web.root, origin);
	if (!script) throw new Error('expected homepage JSON-LD');

	expect(script).toContain('"@type":"Organization"');
	expect(script).toContain('"@id":"https://rasputinai.dev/#organization"');
	expect(script).toContain('"@type":"SoftwareApplication"');
	expect(script).toContain('"@id":"https://rasputinai.dev/#software"');
	expect(script).toContain('"@type":"WebSite"');
	expect(script).toContain('"codeRepository":"https://github.com/Rasputin-AI/rasputin"');
	expect(script).toContain('https://github.com/Rasputin-AI/rasputin');
	expect(jsonLdPayload(script).includes('<')).toBe(false);
});

test('pricing JSON-LD lists every billing plan', () => {
	const script = serializePageJsonLdScript(ROUTES.web.pricing, origin);
	if (!script) throw new Error('expected pricing JSON-LD');

	expect(script).toContain('"@type":"WebPage"');
	expect(script).toContain('"@id":"https://rasputinai.dev/#software"');
	for (const plan of BILLING_PLANS) {
		expect(script).toContain(`"name":"${plan.displayName}"`);
		expect(script).toContain(`"price":"${plan.monthlyPriceUsd}"`);
	}
});

test('docs guides use TechArticle with the page title and canonical URL', () => {
	const path = ROUTES.web.documentation.sdks.node.installation;
	const script = serializePageJsonLdScript(`${path}.md`, origin);
	if (!script) throw new Error('expected docs JSON-LD');

	expect(script).toContain('"@type":"TechArticle"');
	expect(script).toContain('"name":"Installation"');
	expect(script).toContain(`"url":"${origin}${path}"`);
	expect(script).not.toContain(`${path}.md`);
});

test('auth and dashboard paths do not emit JSON-LD', () => {
	expect(serializePageJsonLdScript(ROUTES.web.auth, origin)).toBeNull();
	expect(serializePageJsonLdScript(ROUTES.web.dashboard.root, origin)).toBeNull();
});

test('docs indexes use CollectionPage and the blog index uses Blog', () => {
	const docs = serializePageJsonLdScript(ROUTES.web.documentation.root, origin);
	if (!docs) throw new Error('expected docs index JSON-LD');
	expect(docs).toContain('"@type":"CollectionPage"');
	expect(docs).toContain('"name":"Documentation"');

	const blog = serializePageJsonLdScript(ROUTES.web.blog, origin);
	if (!blog) throw new Error('expected blog index JSON-LD');
	expect(blog).toContain('"@type":"Blog"');
	expect(blog).toContain('"@id":"https://rasputinai.dev/blog"');
});

test('blog posting JSON-LD keeps breadcrumbs and escapes angle brackets', () => {
	const script = serializePageJsonLdScript(ROUTES.web.blogPost('why-runtime-recordings'), origin, {
		slug: 'why-runtime-recordings',
		title: 'Why stack traces are not enough',
		description: 'A stack trace names the throw site <id>.',
		author: 'Rasputin',
		category: 'Engineering',
		categorySlug: 'engineering',
		tags: ['runtime-recorder', 'node'],
		publishedAt: '2026-11-11',
		publishedOn: 'Nov 11, 2026',
		readMinutes: 5,
	});
	if (!script) throw new Error('expected blog posting JSON-LD');

	expect(script).toContain('"@type":"BlogPosting"');
	expect(script).not.toContain('dateModified');
	expect(script).toContain('"timeRequired":"PT5M"');
	expect(script).toContain('"@type":"BreadcrumbList"');
	expect(script).toContain('"name":"Blog"');
	const payload = jsonLdPayload(script);
	expect(payload).toContain('\\u003c');
	expect(payload.includes('<')).toBe(false);
});
