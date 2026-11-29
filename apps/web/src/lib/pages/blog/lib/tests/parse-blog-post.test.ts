import { expect, test } from 'bun:test';
import { PAGE_HEAD_DESCRIPTION_MAX_LENGTH } from '~core/constants';
import { parseBlogPost } from '../parse-blog-post';

const post = (frontmatter: string, body = 'Hello.') =>
	parseBlogPost('why-runtime-recordings', `---\n${frontmatter}\n---\n\n${body}\n`);

const valid = `title: Why stack traces are not enough
description: A stack trace names the throw site. Production debugging needs the calls and values from the run that failed.
author: Rasputin
category: Engineering
tags: runtime-recorder, node
publishedAt: 2026-11-11`;

test('parses frontmatter, display date, and body', () => {
	const parsed = post(`${valid}\ndraft: false`);

	expect(parsed.slug).toBe('why-runtime-recordings');
	expect(parsed.title).toBe('Why stack traces are not enough');
	expect(parsed.author).toBe('Rasputin');
	expect(parsed.category).toBe('Engineering');
	expect(parsed.categorySlug).toBe('engineering');
	expect(parsed.tags).toEqual(['runtime-recorder', 'node']);
	expect(parsed.publishedAt).toBe('2026-11-11');
	expect(parsed.publishedOn).toBe('Nov 11, 2026');
	expect(parsed.updatedAt).toBeUndefined();
	expect(parsed.readMinutes).toBe(1);
	expect(parsed.draft).toBe(false);
	expect(parsed.body).toBe('Hello.');
});

test('treats a missing draft field as published', () => {
	expect(post(valid).draft).toBe(false);
});

test('reads quoted values and draft true', () => {
	const parsed = post(`title: "Why: recordings"
description: "Short description for the post."
author: 'Ada Lovelace'
category: Product
tags: [Node.js, bun]
publishedAt: 2026-01-02
draft: true`);

	expect(parsed.title).toBe('Why: recordings');
	expect(parsed.author).toBe('Ada Lovelace');
	expect(parsed.category).toBe('Product');
	expect(parsed.tags).toEqual(['Node.js', 'bun']);
	expect(parsed.publishedOn).toBe('Jan 2, 2026');
	expect(parsed.draft).toBe(true);
});

test('parses the shipped example post', async () => {
	const raw = await Bun.file(
		new URL('../../posts/introducing-rasputin.md', import.meta.url),
	).text();
	const parsed = parseBlogPost('introducing-rasputin', raw);

	expect(parsed.title).toBe('Introducing Rasputin');
	expect(parsed.author).toMatch(/\S/);
	expect(parsed.category).toBe('Engineering');
	expect(parsed.draft).toBe(false);
	expect(parsed.body.includes('Function-level instrumentation')).toBe(true);
	expect(parsed.updatedAt).toBe('2026-11-28');
	expect(parsed.description.length).toBeLessThanOrEqual(PAGE_HEAD_DESCRIPTION_MAX_LENGTH);
});

test('parses optional updatedAt on or after publishedAt', () => {
	const parsed = post(`${valid}\nupdatedAt: 2026-12-01`);

	expect(parsed.updatedAt).toBe('2026-12-01');
	expect(post(`${valid}\nupdatedAt: 2026-11-11`).updatedAt).toBe('2026-11-11');
});

test('rejects missing frontmatter, fields, dates, slugs, and overlong descriptions', () => {
	expect(() => parseBlogPost('why-runtime-recordings', 'No frontmatter')).toThrow(
		'missing YAML frontmatter',
	);
	expect(() => parseBlogPost('Not-Kebab', `---\n${valid}\n---\n`)).toThrow('lowercase kebab-case');
	expect(() => post('title: Only a title')).toThrow('missing description');
	expect(() => post(valid.replace('category: Engineering\n', ''))).toThrow('missing category');
	expect(() => post(valid.replace('Engineering', '!!!'))).toThrow('letter or number');
	expect(post(valid.replace('\ntags: runtime-recorder, node', '')).tags).toEqual([]);
	expect(() => post(valid.replace('2026-11-11', '11-11-2026'))).toThrow('YYYY-MM-DD');
	expect(() => post(valid.replace('2026-11-11', '2026-02-31'))).toThrow('real calendar date');
	expect(() => post(`${valid}\nupdatedAt: 11-11-2026`)).toThrow('YYYY-MM-DD');
	expect(() => post(`${valid}\nupdatedAt: 2026-11-10`)).toThrow('on or after publishedAt');
	expect(() => post(`${valid}\ndraft: yes`)).toThrow('draft must be true or false');
	expect(() =>
		post(
			`${valid.replace(
				'A stack trace names the throw site. Production debugging needs the calls and values from the run that failed.',
				`${'a'.repeat(PAGE_HEAD_DESCRIPTION_MAX_LENGTH + 1)}`,
			)}`,
		),
	).toThrow(`max ${PAGE_HEAD_DESCRIPTION_MAX_LENGTH}`);
});
