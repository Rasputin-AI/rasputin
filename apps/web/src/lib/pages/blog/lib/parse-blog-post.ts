import { PAGE_HEAD_DESCRIPTION_MAX_LENGTH } from '~core/constants';
import { blogHeadingId } from './blog-heading-id';
import { estimateBlogReadMinutes } from './estimate-blog-read-minutes';

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MONTHS = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec',
] as const;

export type BlogPostMeta = {
	slug: string;
	title: string;
	description: string;
	author: string;
	category: string;
	categorySlug: string;
	tags: string[];
	publishedAt: string;
	publishedOn: string;
	updatedAt?: string;
	readMinutes: number;
};

export type ParsedBlogPost = BlogPostMeta & {
	draft: boolean;
	body: string;
};

const unquote = (value: string): string => {
	if (value.length >= 2) {
		const start = value[0];
		const end = value[value.length - 1];
		if ((start === '"' && end === '"') || (start === "'" && end === "'")) {
			return value.slice(1, -1);
		}
	}

	return value;
};

const parseFrontmatterBlock = (block: string, slug: string): Record<string, string> => {
	const attributes: Record<string, string> = {};

	for (const line of block.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed) continue;

		const colon = trimmed.indexOf(':');
		if (colon === -1) {
			throw new Error(`Blog post "${slug}" has an invalid frontmatter line: ${trimmed}`);
		}

		const key = trimmed.slice(0, colon).trim();
		const value = unquote(trimmed.slice(colon + 1).trim());
		if (!key) {
			throw new Error(`Blog post "${slug}" has an invalid frontmatter line: ${trimmed}`);
		}

		attributes[key] = value;
	}

	return attributes;
};

const requiredField = (attributes: Record<string, string>, key: string, slug: string): string => {
	const value = attributes[key]?.trim();
	if (!value) {
		throw new Error(`Blog post "${slug}" is missing ${key}.`);
	}

	return value;
};

const parseTags = (value: string | undefined): string[] => {
	if (!value) return [];

	const inner = value.trim().replace(/^\[/, '').replace(/\]$/, '');
	const tags: string[] = [];
	const seen = new Set<string>();

	for (const part of inner.split(',')) {
		const tag = unquote(part.trim());
		if (!tag) continue;

		const key = tag.toLowerCase();
		if (seen.has(key)) continue;

		seen.add(key);
		tags.push(tag);
	}

	return tags;
};

const parseDraft = (value: string | undefined, slug: string): boolean => {
	if (value === undefined || value === 'false') return false;
	if (value === 'true') return true;
	throw new Error(`Blog post "${slug}" draft must be true or false.`);
};

const formatDisplayDate = (date: string): string => {
	const [year, month, day] = date.split('-').map(Number);
	return `${MONTHS[month - 1]} ${day}, ${year}`;
};

const assertCalendarDate = (value: string, field: string, slug: string) => {
	if (!DATE_PATTERN.test(value)) {
		throw new Error(`Blog post "${slug}" ${field} must be YYYY-MM-DD.`);
	}

	const instant = new Date(`${value}T00:00:00.000Z`);
	if (Number.isNaN(instant.getTime()) || instant.toISOString().slice(0, 10) !== value) {
		throw new Error(`Blog post "${slug}" ${field} is not a real calendar date.`);
	}
};

export const parseBlogPost = (slug: string, raw: string): ParsedBlogPost => {
	if (!SLUG_PATTERN.test(slug)) {
		throw new Error(`Blog post slug "${slug}" must be lowercase kebab-case.`);
	}

	const match = raw.match(FRONTMATTER_PATTERN);
	if (!match) {
		throw new Error(`Blog post "${slug}" is missing YAML frontmatter.`);
	}

	const attributes = parseFrontmatterBlock(match[1], slug);
	const title = requiredField(attributes, 'title', slug);
	const description = requiredField(attributes, 'description', slug);
	const author = requiredField(attributes, 'author', slug);
	const category = requiredField(attributes, 'category', slug);
	const categorySlug = blogHeadingId(category);
	const publishedAt = requiredField(attributes, 'publishedAt', slug);

	if (!categorySlug) {
		throw new Error(`Blog post "${slug}" category must include a letter or number.`);
	}

	if (description.length > PAGE_HEAD_DESCRIPTION_MAX_LENGTH) {
		throw new Error(
			`Blog post "${slug}" description is ${description.length} characters (max ${PAGE_HEAD_DESCRIPTION_MAX_LENGTH}).`,
		);
	}

	assertCalendarDate(publishedAt, 'publishedAt', slug);

	const updatedAt = attributes.updatedAt?.trim() || undefined;
	if (updatedAt) {
		assertCalendarDate(updatedAt, 'updatedAt', slug);
		if (updatedAt < publishedAt) {
			throw new Error(`Blog post "${slug}" updatedAt must be on or after publishedAt.`);
		}
	}

	const body = raw.slice(match[0].length).trim();

	return {
		slug,
		title,
		description,
		author,
		category,
		categorySlug,
		tags: parseTags(attributes.tags),
		publishedAt,
		publishedOn: formatDisplayDate(publishedAt),
		...(updatedAt ? { updatedAt } : {}),
		readMinutes: estimateBlogReadMinutes(body),
		draft: parseDraft(attributes.draft, slug),
		body,
	};
};
