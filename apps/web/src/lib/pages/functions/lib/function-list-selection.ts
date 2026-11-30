import type { FunctionListItem } from '~core/data-types';

type FunctionListKeyEvent = {
	key: string;
	altKey?: boolean;
	ctrlKey?: boolean;
	metaKey?: boolean;
	target?: EventTarget | null;
};

export const functionListItemKey = (item: FunctionListItem): string =>
	`${item.logical_key}:${item.release ?? ''}`;

export const resolveFunctionListSelection = (
	items: FunctionListItem[],
	selected: FunctionListItem | null,
): FunctionListItem | null => {
	if (!selected) return null;
	return items.find((item) => functionListItemKey(item) === functionListItemKey(selected)) ?? null;
};

export const moveFunctionListSelection = (
	items: FunctionListItem[],
	selected: FunctionListItem | null,
	delta: number,
): FunctionListItem | null => {
	if (items.length === 0) return null;

	const index = selected
		? items.findIndex((item) => functionListItemKey(item) === functionListItemKey(selected))
		: -1;

    const from = index === -1 ? (delta > 0 ? -1 : items.length) : index;
	const next = from + delta;
	if (next < 0 || next >= items.length) return selected;

	return items[next] ?? null;
};

export const functionListKeyEventDelta = (event: FunctionListKeyEvent): -1 | 1 | null => {
	if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return null;
	if (event.altKey || event.ctrlKey || event.metaKey) return null;

	const target = event.target;
	if (
		target &&
		typeof target === 'object' &&
		'closest' in target &&
		typeof target.closest === 'function' &&
		target.closest('input, textarea, select, [contenteditable="true"]')
	) {
		return null;
	}

	return event.key === 'ArrowDown' ? 1 : -1;
};
