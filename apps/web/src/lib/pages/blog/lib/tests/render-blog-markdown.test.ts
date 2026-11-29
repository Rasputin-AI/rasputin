import { expect, test } from 'bun:test';
import { renderBlogMarkdown } from '../render-blog-markdown';

test('renders headings with ids, GFM, and highlighted code', () => {
	const html = renderBlogMarkdown(`## What a recording adds

A paragraph.

\`\`\`ts
const value = 1;
\`\`\`
`);

	expect(html).toContain('<h2 id="what-a-recording-adds">');
	expect(html).toContain('<p>A paragraph.</p>');
	expect(html).toContain('hljs');
	expect(html).toContain('language-ts');
});

test('keeps internal links in-app and opens external https in a new tab', () => {
	const html = renderBlogMarkdown('[Docs](/docs) and [site](https://rasputinai.dev/docs).');

	expect(html).toContain('<a href="/docs">Docs</a>');
	expect(html).toContain(
		'<a href="https://rasputinai.dev/docs" rel="noopener noreferrer" target="_blank">site</a>',
	);
});

test('strips raw HTML, unsafe urls, and unsafe images', () => {
	const html = renderBlogMarkdown(`<script>alert(1)</script>

[bad](javascript:alert(1))

![ok](/blog/diagram.png)

![no](javascript:alert(1))
`);

	expect(html).not.toContain('<script>');
	expect(html).not.toContain('javascript:alert');
	expect(html).toContain('<img src="/blog/diagram.png" alt="ok" />');
});
