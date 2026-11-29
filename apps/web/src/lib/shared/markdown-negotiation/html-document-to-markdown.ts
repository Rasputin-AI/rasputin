import { htmlToMarkdown } from 'accept-md-runtime';
import { convertHtmlTablesForMarkdown } from './html-tables-to-markdown';

const MARKDOWN_CLEAN_SELECTORS = [
	'head',
	'nav:not([aria-label="Documentation"])',
	'footer',
	'[aria-hidden="true"]',
	'[data-no-markdown]',
	'script',
	'style',
];

const AGENT_FRONTMATTER_KEYS = new Set(['title', 'description', 'canonical']);

const JSON_LD_SCRIPT =
	/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi;

const slimAgentMarkdown = (markdown: string): string => {
	const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n*/);
	if (!match || match[1] === undefined) return markdown;

	const kept = match[1].split('\n').filter((line) => {
		const key = line.match(/^([A-Za-z_]+):/)?.[1];
		return Boolean(key && AGENT_FRONTMATTER_KEYS.has(key));
	});

	const body = markdown.slice(match[0].length).trim();
	if (kept.length === 0) return body;

	return `---\n${kept.join('\n')}\n---\n\n${body}\n`;
};

export const htmlDocumentToMarkdown = (html: string): string => {
	// accept-md copies JSON-LD scripts into an appendix after conversion. Strip them
	// from the input instead of cutting the markdown at a matching heading.
	const converted = convertHtmlTablesForMarkdown(html.replace(JSON_LD_SCRIPT, ''));

	return slimAgentMarkdown(
		htmlToMarkdown(converted.html, {
			cleanSelectors: MARKDOWN_CLEAN_SELECTORS,
			transformers: [converted.restore],
		}),
	);
};
