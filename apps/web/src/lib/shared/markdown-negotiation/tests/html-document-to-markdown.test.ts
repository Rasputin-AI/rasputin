import { expect, test } from 'bun:test';
import { htmlDocumentToMarkdown } from '../html-document-to-markdown';

const htmlPage = (body: string) => `<!doctype html>
<html lang="en">
  <head>
    <title>Documentation | Rasputin</title>
    <meta name="description" content="Everything you and your agent need." />
    <link rel="canonical" href="http://localhost:5173/docs" />
    <meta property="og:title" content="Documentation" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">{"@type":"CollectionPage","url":"http://localhost:5173/docs"}</script>
  </head>
  <body>
    ${body}
  </body>
</html>`;

test('docs index markdown keeps SDK and MCP links and drops layout chrome', () => {
	const markdown = htmlDocumentToMarkdown(
		htmlPage(`
			<header data-no-markdown>
				<a href="/docs"><img src="/logos/rasputin-logo-with-text-transparent-bg-v1.png" alt="Rasputin" /></a>
				<a href="/dashboard">Dashboard</a>
			</header>
			<nav aria-label="Documentation pages">
				<a href="/docs/sdks/node/installation">Installation</a>
			</nav>
			<article>
				<div aria-hidden="true">
					<img src="/logos/rasputin-logo-transparent-bg-v1.png" alt="" />
				</div>
				<h1>Get started with Rasputin</h1>
				<p>Everything you and your agent need to understand and fix production issues.</p>
				<nav aria-label="Documentation">
					<a href="/docs/sdks">SDKs</a>
					<a href="/docs/mcp">MCP</a>
				</nav>
			</article>
		`),
	);

	expect(markdown).toContain('title: "Documentation | Rasputin"');
	expect(markdown).toContain('description: "Everything you and your agent need."');
	expect(markdown).toContain('canonical: "http://localhost:5173/docs"');
	expect(markdown).not.toContain('og_title');
	expect(markdown).not.toContain('twitter_card');
	expect(markdown).not.toContain('Structured Data (JSON-LD)');
	expect(markdown).toContain('# Get started with Rasputin');
	expect(markdown).toContain('[SDKs](/docs/sdks)');
	expect(markdown).toContain('[MCP](/docs/mcp)');
	expect(markdown).not.toContain('Dashboard');
	expect(markdown).not.toContain('Installation');
	expect(markdown).not.toContain('rasputin-logo-transparent-bg-v1.png');
});

test('guide markdown keeps install commands', () => {
	const markdown = htmlDocumentToMarkdown(
		htmlPage(`
			<nav aria-label="Documentation pages"><a href="/docs">Docs</a></nav>
			<article>
				<h1>Installation</h1>
				<pre><code>npm install @rasputin-ai/node</code></pre>
			</article>
		`),
	);

	expect(markdown).toContain('# Installation');
	expect(markdown).toContain('npm install @rasputin-ai/node');
	expect(markdown).not.toContain('[Docs](/docs)');
});

test('keeps an article heading that matches the JSON-LD appendix title', () => {
	const markdown = htmlDocumentToMarkdown(
		htmlPage(`
			<article>
				<h1>Guide</h1>
				<h2>Structured Data (JSON-LD)</h2>
				<p>Agents should still see this paragraph.</p>
				<pre><code>## Structured Data (JSON-LD)
{"@type":"Example"}</code></pre>
			</article>
		`),
	);

	expect(markdown).toContain('## Structured Data (JSON-LD)');
	expect(markdown).toContain('Agents should still see this paragraph.');
	expect(markdown).toContain('{"@type":"Example"}');
	expect(markdown).not.toContain('"@type": "CollectionPage"');
});
