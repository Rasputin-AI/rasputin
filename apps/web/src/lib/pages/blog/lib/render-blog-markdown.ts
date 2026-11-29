import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import { highlightCode } from '$lib/shared/highlight-code';
import { blogHeadingId } from './blog-heading-id';

const escapeHtml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

const isSafeHref = (href: string): boolean => /^(https?:|mailto:|\/|#)/i.test(href.trim());

const isSafeImageSrc = (src: string): boolean => {
	const value = src.trim();
	if (value.startsWith('//')) return false;
	return /^(https?:|\/)/i.test(value);
};

const marked = new Marked(
	markedHighlight({
		langPrefix: 'hljs language-',
		highlight(code, lang) {
			return highlightCode(code, lang);
		},
	}),
	{
		gfm: true,
		breaks: false,
		renderer: {
			html() {
				return '';
			},
			heading({ depth, text, tokens }) {
				const html = this.parser.parseInline(tokens);
				const id = blogHeadingId(text);
				if (!id) return `<h${depth}>${html}</h${depth}>\n`;
				return `<h${depth} id="${escapeHtml(id)}">${html}</h${depth}>\n`;
			},
			link({ href, title, tokens }) {
				const text = this.parser.parseInline(tokens);
				if (!isSafeHref(href)) return text;

				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				const external = /^https?:/i.test(href.trim());
				const relTarget = external ? ' rel="noopener noreferrer" target="_blank"' : '';
				return `<a href="${escapeHtml(href)}"${relTarget}${titleAttr}>${text}</a>`;
			},
			image({ href, title, text }) {
				if (!isSafeImageSrc(href)) return '';

				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${titleAttr} />`;
			},
		},
	},
);

export const renderBlogMarkdown = (markdown: string): string => {
	const trimmed = markdown.trim();
	if (!trimmed) return '';

	const html = marked.parse(trimmed, { async: false });
	if (typeof html !== 'string') {
		throw new Error('Expected synchronous markdown parse.');
	}

	return html;
};
