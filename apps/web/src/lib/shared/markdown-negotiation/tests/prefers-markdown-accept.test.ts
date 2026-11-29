import { expect, test } from 'bun:test';
import { prefersMarkdownAccept } from '../prefers-markdown-accept';

test('requires an explicit markdown media type', () => {
	expect(prefersMarkdownAccept(null)).toBe(false);
	expect(prefersMarkdownAccept('text/html')).toBe(false);
	expect(prefersMarkdownAccept('*/*')).toBe(false);
	expect(prefersMarkdownAccept('text/markdown')).toBe(true);
	expect(prefersMarkdownAccept('text/x-markdown')).toBe(true);
	expect(prefersMarkdownAccept('application/markdown')).toBe(true);
});

test('ignores wildcards and prefers HTML when qualities are equal', () => {
	expect(prefersMarkdownAccept('text/html, text/markdown')).toBe(false);
	expect(prefersMarkdownAccept('text/markdown;q=0.8, text/html;q=0.8')).toBe(false);
	expect(prefersMarkdownAccept('text/markdown;q=0.9, text/html;q=0.8')).toBe(true);
	expect(prefersMarkdownAccept('text/html;q=0.9, */*;q=0.8, text/markdown;q=0.7')).toBe(false);
});
