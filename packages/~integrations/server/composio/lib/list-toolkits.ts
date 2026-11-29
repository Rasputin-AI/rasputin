import type { ToolkitCatalogItem } from '~core/data-types';
import type { ToolkitRecord } from './composio-types';
import { getToolkit } from './get-toolkit';
import { investigationToolkitSlugs } from './investigation-toolkit-slugs';
import { UnknownToolkitError } from './unknown-toolkit-error';

const PAGE_SIZE = 20;

let catalogPromise: Promise<ToolkitCatalogItem[]> | undefined;

const toCatalogItem = (toolkit: ToolkitRecord): ToolkitCatalogItem => ({
	slug: toolkit.slug,
	name: toolkit.name,
	description: toolkit.meta?.description ?? null,
	logo_url: toolkit.meta?.logo ?? null,
});

const matchesSearch = (item: ToolkitCatalogItem, needle: string): boolean =>
	item.slug.toLowerCase().includes(needle) ||
	item.name.toLowerCase().includes(needle) ||
	(item.description?.toLowerCase().includes(needle) ?? false);

const loadInvestigationToolkitCatalog = (): Promise<ToolkitCatalogItem[]> => {
	if (!catalogPromise) {
		catalogPromise = Promise.all(
			investigationToolkitSlugs.map(async (slug) => {
				try {
					return toCatalogItem(await getToolkit(slug));
				} catch (error) {
					if (error instanceof UnknownToolkitError) return null;
					throw error;
				}
			}),
		).then((items) =>
			items
				.filter((item): item is ToolkitCatalogItem => item !== null)
				.sort((left, right) => left.name.localeCompare(right.name)),
		);
	}

	return catalogPromise;
};

export const resetInvestigationToolkitCatalog = (): void => {
	catalogPromise = undefined;
};

export const findInvestigationToolkit = async (
	slug: string,
): Promise<ToolkitCatalogItem | null> => {
	const needle = slug.trim().toLowerCase();
	const catalog = await loadInvestigationToolkitCatalog();
	return catalog.find((item) => item.slug.toLowerCase() === needle) ?? null;
};

export const listToolkits = async (input?: {
	search?: string;
	cursor?: string;
}): Promise<{ items: ToolkitCatalogItem[]; next_cursor: string | null }> => {
	const catalog = await loadInvestigationToolkitCatalog();
	const needle = input?.search?.trim().toLowerCase();
	const filtered = catalog.filter((item) => !needle || matchesSearch(item, needle));

	const cursor = input?.cursor?.trim().toLowerCase();
	const start = cursor ? filtered.findIndex((item) => item.slug.toLowerCase() === cursor) + 1 : 0;
	const page = filtered.slice(start, start + PAGE_SIZE);
	const hasMore = start + PAGE_SIZE < filtered.length;

	return {
		items: page,
		next_cursor: hasMore ? (page.at(-1)?.slug ?? null) : null,
	};
};
