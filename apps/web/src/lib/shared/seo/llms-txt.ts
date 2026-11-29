import { RASPUTIN_GITHUB_REPO_URL, RASPUTIN_GITHUB_SDK_URL } from '$lib/shared/site';
import { type LlmsGroup, ROUTES, WEB_PAGE_HEAD_BY_PATH } from '~core/constants';
import { markdownAliasPath } from './markdown-alias-path';

const LLMS_INTRO = `# Rasputin

> Rasputin helps developers and coding agents understand what their software does in production.

Install the SDK and deploy as usual. Rasputin tracks performance down to individual functions, groups production errors, and can record a real execution without adding logs or redeploying.

Performance metrics show latency, call counts, and failures across routes, jobs, and functions. Error monitoring groups related failures into one issue. Recordings include function calls, arguments, return values, and exceptions. Rasputin attaches that context when an execution fails, or when you use Capture to record the next matching executions. Connect over MCP so a coding agent can inspect the same data and start those sessions from the editor.

Rasputin can also investigate an error in a sandbox using recorded evidence and the deployed code, then propose a fix for review. Sandbox behavior is not historical production evidence, and a proposed fix is not production recovery until it ships.
`;

const LLMS_GROUP_HEADINGS: Record<LlmsGroup, string> = {
	product: 'Product',
	sdk: 'SDK integrations',
	recorder: 'Runtime recorder',
	errors: 'Error reporting and source context',
	security: 'Security',
	blog: 'Blog',
	optional: 'Optional',
};

const LLMS_GROUP_ORDER: LlmsGroup[] = [
	'product',
	'sdk',
	'recorder',
	'errors',
	'security',
	'blog',
	'optional',
];

const LLMS_EXTRA_LINKS: {
	group: LlmsGroup;
	href: string;
	label: string;
	description: string;
}[] = [
	{
		group: 'product',
		href: ROUTES.web.agentOnboarding,
		label: 'Agent onboarding',
		description:
			'Single document for AI agents covering install, instrumentation, releases, and MCP.',
	},
	{
		group: 'product',
		href: RASPUTIN_GITHUB_REPO_URL,
		label: 'Github',
		description: 'Rasputin source repository.',
	},
	{
		group: 'product',
		href: RASPUTIN_GITHUB_SDK_URL,
		label: 'JavaScript SDK source',
		description: 'Published `@rasputin-ai/*` packages.',
	},
	{
		group: 'optional',
		href: ROUTES.web.auth,
		label: 'Sign up',
		description: 'Create a Rasputin account.',
	},
];

type LlmsLink = {
	href: string;
	label: string;
	description: string;
};

const absoluteHref = (origin: string, href: string): string =>
	href.startsWith('http://') || href.startsWith('https://') ? href : `${origin}${href}`;

const formatLink = (origin: string, link: LlmsLink): string =>
	`- [${link.label}](${absoluteHref(origin, link.href)}): ${link.description}`;

export const buildLlmsTxt = (
	origin: string,
	posts: { slug: string; title: string; description: string }[],
): string => {
	const grouped = new Map<LlmsGroup, LlmsLink[]>(LLMS_GROUP_ORDER.map((group) => [group, []]));

	for (const [path, head] of Object.entries(WEB_PAGE_HEAD_BY_PATH)) {
		if (!head.llms) continue;
		grouped.get(head.llms.group)?.push({
			href: markdownAliasPath(path),
			label: head.llms.label ?? head.title,
			description: head.llms.description ?? head.description,
		});
	}

	for (const extra of LLMS_EXTRA_LINKS) {
		grouped.get(extra.group)?.push({
			href: extra.href,
			label: extra.label,
			description: extra.description,
		});
	}

	for (const post of posts) {
		grouped.get('blog')?.push({
			href: markdownAliasPath(ROUTES.web.blogPost(post.slug)),
			label: post.title,
			description: post.description,
		});
	}

	const sections = [LLMS_INTRO.trimEnd()];

	for (const group of LLMS_GROUP_ORDER) {
		const links = grouped.get(group) ?? [];
		if (links.length === 0) continue;
		sections.push(
			`## ${LLMS_GROUP_HEADINGS[group]}\n\n${links.map((link) => formatLink(origin, link)).join('\n')}`,
		);
	}

	return `${sections.join('\n\n')}\n`;
};
