export const isDashboardNavItemActive = (
	currentPath: string,
	href: string,
	itemHrefs: readonly string[],
): boolean => {
	const matches = itemHrefs.filter(
		(itemHref) => currentPath === itemHref || currentPath.startsWith(`${itemHref}/`),
	);

	if (matches.length === 0) return false;

	const longest = matches.reduce((longestHref, itemHref) =>
		itemHref.length > longestHref.length ? itemHref : longestHref,
	);

	return longest === href;
};
