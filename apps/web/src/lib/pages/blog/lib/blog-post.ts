import type { BlogTocItem } from './extract-blog-toc';
import type { BlogPostMeta } from './parse-blog-post';

export type BlogPost = BlogPostMeta & {
	html: string;
	toc: BlogTocItem[];
};
