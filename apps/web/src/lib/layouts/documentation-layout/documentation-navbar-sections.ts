import type { Component } from 'svelte';
import { DOCS_PAGES, type DocsNavSectionId } from '$lib/pages/docs/lib/docs-page-catalog';
import { type DocsPlatform, isDocsNavPageVisible } from '$lib/pages/docs/lib/docs-platform';
import { CircleCaretSvg, KeySvg, PlayBugSvg } from '~ui/lib/assets';

type DocumentationNavChild = {
	label: string;
	href: string;
};

type DocumentationNavSection = {
	id: DocsNavSectionId;
	label: string;
	icon: Component<{ class?: string }>;
	children: DocumentationNavChild[];
};

const DOCS_NAV_SECTION_CHROME: Omit<DocumentationNavSection, 'children'>[] = [
	{
		id: 'getting-started',
		label: 'Get Started',
		icon: CircleCaretSvg,
	},
	{
		id: 'runtime-recorder',
		label: 'Runtime recorder',
		icon: PlayBugSvg,
	},
	{
		id: 'security',
		label: 'Security',
		icon: KeySvg,
	},
];

export const getDocumentationNavbarSections = (
	pathname: string,
	platform: DocsPlatform | undefined,
): DocumentationNavSection[] => {
	const visiblePages = DOCS_PAGES.filter(
		(docsPage) => docsPage.nav !== undefined && isDocsNavPageVisible(docsPage, pathname, platform),
	);

	return DOCS_NAV_SECTION_CHROME.map((section) => ({
		...section,
		children: visiblePages.flatMap((docsPage) => {
			const nav = docsPage.nav;
			if (nav === undefined || nav.sectionId !== section.id) {
				return [];
			}

			return [{ label: nav.label, href: docsPage.path }];
		}),
	})).filter((section) => section.children.length > 0);
};
