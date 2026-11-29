import { expect, test } from 'bun:test';
import { deriveRuntimeSupportRows } from '$lib/pages/docs/lib/runtime-recorder-content';
import { ROUTES } from '~core/constants';
import { negotiateMarkdownAccept } from '../negotiate-markdown-accept';

const htmlPage = (title: string, body: string) => `<!doctype html>
<html>
  <head>
    <title>${title}</title>
    <meta name="description" content="${title} description" />
    <script type="application/ld+json">{"@type":"WebPage","name":"${title}"}</script>
  </head>
  <body>
    ${body}
  </body>
</html>`;

const htmlResponse = (body: string, status = 200, headers: HeadersInit = {}) =>
	new Response(body, {
		status,
		headers: { 'Content-Type': 'text/html; charset=utf-8', ...headers },
	});

test('eligible HTML pages convert to Markdown with Accept and metadata', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.pricing,
		resolve: async () =>
			htmlResponse(htmlPage('Pricing', '<h1>Pricing</h1><p>Free</p><p>Pro</p><p>Scale</p>')),
	});

	expect(response.status).toBe(200);
	expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(response.headers.get('Vary')).toBe('Accept');
	expect(response.headers.get('Cache-Control')).toBe('private, no-store');
	const markdown = await response.text();
	expect(markdown).toContain('title: "Pricing"');
	expect(markdown).toContain('# Pricing');
	expect(markdown).toContain('Free');
	expect(markdown).toContain('Pro');
	expect(markdown).toContain('Scale');
	expect(markdown).not.toContain('Structured Data (JSON-LD)');
	expect(markdown).not.toContain('og_title');
});

test('eligible HTML still varies on Accept', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: ROUTES.web.root,
		resolve: async () => htmlResponse(htmlPage('Home', '<h1>Home</h1>')),
	});

	expect(response.headers.get('Content-Type')).toContain('text/html');
	expect(response.headers.get('Vary')).toBe('Accept');
});

test('session cookies keep HTML instead of Markdown', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: 'better-auth.session_token=abc',
		pathname: ROUTES.web.root,
		resolve: async () => htmlResponse(htmlPage('Home', '<h1>Home</h1>')),
	});

	expect(response.headers.get('Content-Type')).toContain('text/html');
	expect(response.headers.get('Vary')).toBe('Accept');
});

test('redirects and 404s keep their original responses', async () => {
	const redirect = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.documentation.sdks.node.installation,
		resolve: async () =>
			new Response(null, {
				status: 302,
				headers: { Location: '/docs', 'Content-Type': 'text/html' },
			}),
	});
	expect(redirect.status).toBe(302);
	expect(redirect.headers.get('Location')).toBe('/docs');

	const missing = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: '/does-not-exist',
		resolve: async () => htmlResponse('<h1>404</h1><p>Not Found</p>', 404),
	});
	expect(missing.status).toBe(404);
	expect(missing.headers.get('Content-Type')).toContain('text/html');
	expect(await missing.text()).toContain('<h1>404</h1>');
});

test('auth and dashboard routes are not converted', async () => {
	const auth = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.auth,
		resolve: async () => htmlResponse(htmlPage('Sign in', '<h1>Sign in</h1>')),
	});
	expect(auth.headers.get('Content-Type')).toContain('text/html');
	expect(auth.headers.get('Vary')).toBeNull();
});

test('published blog posts convert when the loader finds them', async () => {
	const converted = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.blogPost('introducing-rasputin'),
		publishedBlogPost: (slug) =>
			slug === 'introducing-rasputin'
				? {
						slug,
						title: 'Introducing Rasputin',
						description: 'Why we are building Rasputin.',
						author: 'Rasputin',
						category: 'Engineering',
						categorySlug: 'engineering',
						tags: [],
						publishedAt: '2026-11-11',
						publishedOn: 'Nov 11, 2026',
						readMinutes: 5,
					}
				: undefined,
		resolve: async () =>
			htmlResponse(htmlPage('Introducing Rasputin', '<h1>Introducing Rasputin</h1>')),
	});
	expect(converted.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');

	const draft = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.blogPost('unpublished-draft'),
		publishedBlogPost: () => undefined,
		resolve: async () => htmlResponse(htmlPage('Draft', '<h1>Draft</h1>')),
	});
	expect(draft.headers.get('Content-Type')).toContain('text/html');
	expect(draft.headers.get('Vary')).toBeNull();
});

test('preserves docs table rows and columns in Markdown', async () => {
	const rows = deriveRuntimeSupportRows('node');
	const table = `<table>
		<thead><tr><th>Environment</th><th>Auto-instrumentation</th></tr></thead>
		<tbody>
			${rows.map((row) => `<tr><td>${row.environment}</td><td>${row.support}</td></tr>`).join('')}
		</tbody>
	</table>`;
	const options = `<table>
		<thead><tr><th>Field</th><th>Required</th><th>What it does</th></tr></thead>
		<tbody>
			<tr>
				<td><code>dsn</code></td>
				<td>Required</td>
				<td>Public project DSN from project settings.</td>
			</tr>
			<tr>
				<td><a href="/docs/sdks/node/configure-releases"><code>release</code></a></td>
				<td>Required</td>
				<td>The Git commit SHA for this deployment.</td>
			</tr>
		</tbody>
	</table>`;

	const response = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.documentation.sdks.node.runtimeRecorder.compatibility,
		resolve: async () => htmlResponse(htmlPage('Auto-instrumentation support', table + options)),
	});
	const markdown = await response.text();

	expect(markdown).toContain('| Environment | Auto-instrumentation |');
	expect(markdown).toContain('| --- | --- |');
	expect(markdown).toContain(
		'| Node.js 22.15 or newer, unbundled ESM/CJS | Use rasputin-instrument, or --import @rasputin-ai/node/instrument/node. Node 22 and 24 are the supported LTS lines. |',
	);
	expect(markdown).toContain(
		'| Single-file bundles (esbuild, tsup, webpack, Vite SSR, Next.js) | Not supported. Use execution.trace(). |',
	);
	expect(markdown).toContain('| Field | Required | What it does |');
	expect(markdown).toContain('| `dsn` | Required | Public project DSN from project settings. |');
	expect(markdown).toContain(
		'| [`release`](/docs/sdks/node/configure-releases) | Required | The Git commit SHA for this deployment. |',
	);
	expect(markdown.includes('\nEnvironment\n\nAuto-instrumentation\n')).toBe(false);
});

test('table cells keep literal dollar sequences', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.documentation.sdks.node.runtimeRecorder.compatibility,
		resolve: async () =>
			htmlResponse(
				htmlPage(
					'Auto-instrumentation support',
					`<table>
						<thead><tr><th>Pattern</th><th>Meaning</th></tr></thead>
						<tbody>
							<tr><td>$&amp;</td><td>matched text</td></tr>
							<tr><td>$$</td><td>a dollar sign</td></tr>
						</tbody>
					</table>`,
				),
			),
	});
	const markdown = await response.text();

	expect(markdown).toContain('| $& | matched text |');
	expect(markdown).toContain('| $$ | a dollar sign |');
	expect(markdown).not.toContain('MDTABLEPLACEHOLDER');
});

test('eligible .md aliases return Markdown without Accept', async () => {
	const pricing = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: `${ROUTES.web.pricing}.md`,
		resolve: async () => htmlResponse(htmlPage('Pricing', '<h1>Pricing</h1><p>Free</p>')),
	});
	expect(pricing.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(await pricing.text()).toContain('# Pricing');

	const home = await negotiateMarkdownAccept({
		accept: '*/*',
		cookie: null,
		pathname: '/index.md',
		resolve: async () => htmlResponse(htmlPage('Home', '<h1>Home</h1>')),
	});
	expect(home.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
});

test('published blog .md aliases convert without Accept', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: `${ROUTES.web.blogPost('introducing-rasputin')}.md`,
		publishedBlogPost: (slug) =>
			slug === 'introducing-rasputin'
				? {
						slug,
						title: 'Introducing Rasputin',
						description: 'Why we are building Rasputin.',
						author: 'Rasputin',
						category: 'Engineering',
						categorySlug: 'engineering',
						tags: [],
						publishedAt: '2026-11-11',
						publishedOn: 'Nov 11, 2026',
						readMinutes: 5,
					}
				: undefined,
		resolve: async () =>
			htmlResponse(htmlPage('Introducing Rasputin', '<h1>Introducing Rasputin</h1>')),
	});
	expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
});

test('eligible aliases still convert when the .md URL 404s', async () => {
	let loadedPath: string | undefined;
	const response = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: `${ROUTES.web.documentation.root}.md`,
		resolve: async () => htmlResponse('<h1>404</h1>', 404),
		loadHtmlPage: async (htmlPath) => {
			loadedPath = htmlPath;
			return htmlResponse(htmlPage('Documentation', '<h1>Documentation</h1>'));
		},
	});

	expect(loadedPath).toBe(ROUTES.web.documentation.root);
	expect(response.status).toBe(200);
	expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(await response.text()).toContain('# Documentation');
});

test('session cookies still convert eligible .md aliases', async () => {
	const response = await negotiateMarkdownAccept({
		accept: '*/*',
		cookie: 'better-auth.session_token=abc',
		pathname: `${ROUTES.web.documentation.root}.md`,
		resolve: async () => htmlResponse(htmlPage('Documentation', '<h1>Documentation</h1>')),
	});

	expect(response.status).toBe(200);
	expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(response.headers.get('Location')).toBeNull();
	expect(await response.text()).toContain('# Documentation');
});

test('ineligible .md URLs are not converted', async () => {
	const auth = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: `${ROUTES.web.auth}.md`,
		resolve: async () => htmlResponse(htmlPage('Sign in', '<h1>Sign in</h1>')),
	});
	expect(auth.headers.get('Content-Type')).toContain('text/html');
	expect(auth.headers.get('Vary')).toBeNull();

	const skill = await negotiateMarkdownAccept({
		accept: 'text/html',
		cookie: null,
		pathname: ROUTES.web.agentOnboarding,
		resolve: async () =>
			new Response('# Skill', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } }),
	});
	expect(skill.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(await skill.text()).toBe('# Skill');
});

test('Markdown keeps language and robots headers and drops HTML validators', async () => {
	const response = await negotiateMarkdownAccept({
		accept: 'text/markdown',
		cookie: null,
		pathname: ROUTES.web.pricing,
		resolve: async () =>
			htmlResponse(htmlPage('Pricing', '<h1>Pricing</h1>'), 200, {
				Vary: 'Origin',
				'Content-Language': 'en',
				'X-Robots-Tag': 'all',
				ETag: '"html-body"',
				'Last-Modified': 'Wed, 01 Jan 2020 00:00:00 GMT',
				'Set-Cookie': 'session=1; Path=/',
			}),
	});

	expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8');
	expect(response.headers.get('Cache-Control')).toBe('private, no-store');
	expect(response.headers.get('Vary')).toBe('Origin, Accept');
	expect(response.headers.get('Content-Language')).toBe('en');
	expect(response.headers.get('X-Robots-Tag')).toBe('all');
	expect(response.headers.get('ETag')).toBeNull();
	expect(response.headers.get('Last-Modified')).toBeNull();
	expect(response.headers.getSetCookie()).toEqual(['session=1; Path=/']);
});
