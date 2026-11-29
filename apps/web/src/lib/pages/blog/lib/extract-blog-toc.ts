import { blogHeadingId } from './blog-heading-id';

export type BlogTocItem = {
	id: string;
	label: string;
	depth: 0 | 1;
};

const HEADING_PATTERN = /^(#{2,3})\s+(.+?)\s*$/;

export const extractBlogToc = (markdown: string): BlogTocItem[] => {
	const items: BlogTocItem[] = [];
	const seen = new Set<string>();

	for (const line of markdown.split('\n')) {
		const match = HEADING_PATTERN.exec(line);
		if (!match) continue;

		const label = match[2].replace(/#+\s*$/, '').trim();
		const id = blogHeadingId(label);
		if (!id || seen.has(id)) continue;

		seen.add(id);
		items.push({
			id,
			label,
			depth: match[1].length === 2 ? 0 : 1,
		});
	}

	return items;
};
