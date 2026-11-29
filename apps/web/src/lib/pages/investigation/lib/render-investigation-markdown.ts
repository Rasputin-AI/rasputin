import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import { highlightCode } from '$lib/shared/highlight-code';

const escapeHtml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

const isSafeHref = (href: string): boolean => /^(https?:|mailto:|\/|#)/i.test(href.trim());

const marked = new Marked(
	markedHighlight({
		langPrefix: 'hljs language-',
		highlight(code, lang) {
			return highlightCode(code, lang);
		},
	}),
	{
		gfm: true,
		breaks: true,
		renderer: {
			html() {
				return '';
			},
			image() {
				return '';
			},
			hr() {
				return '';
			},
			heading({ tokens }) {
				return `<p><strong>${this.parser.parseInline(tokens)}</strong></p>\n`;
			},
			link({ href, title, tokens }) {
				const text = this.parser.parseInline(tokens);
				if (!isSafeHref(href)) return text;

				const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
				return `<a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank"${titleAttr}>${text}</a>`;
			},
		},
	},
);

export const renderInvestigationMarkdown = (markdown: string): string => {
	const trimmed = markdown.trim();
	if (!trimmed) return '';
	return marked.parse(trimmed, { async: false });
};
