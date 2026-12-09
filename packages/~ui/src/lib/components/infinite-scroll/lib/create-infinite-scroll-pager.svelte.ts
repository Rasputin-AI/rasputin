import { untrack } from 'svelte';
import { createInfiniteScrollLiveRefresh } from './create-infinite-scroll-live-refresh.ts';

export type InfiniteScrollLoadPage<T> = (
	cursor?: string,
) => Promise<{ items: T[]; next_cursor: string | null }>;

export const createInfiniteScrollPager = <T>({
	loadPage,
	getListKey,
	getLiveStamp,
	onItemsChange,
}: {
	loadPage: InfiniteScrollLoadPage<T>;
	getListKey: () => unknown;
	getLiveStamp: () => unknown;
	onItemsChange?: (items: T[]) => void;
}) => {
	let items = $state<T[]>([]);
	let next_cursor = $state<string | null>(null);
	let loading = $state(true);
	let loadingMore = $state(false);
	let loadError = $state<string | null>(null);
	let seq = 0;
	const live = createInfiniteScrollLiveRefresh();

	const applyFirstPage = (batch: T[], cursor: string | null) => {
		items = batch;
		onItemsChange?.(items);
		next_cursor = cursor;
	};

	const finish = (request: number) => {
		if (request !== seq) return;
		if (live.end() === 'refresh') void refreshLatestPage();
	};

	const refreshLatestPage = async () => {
		const request = ++seq;
		loadingMore = false;
		live.begin();
		try {
			const page = await loadPage();
			if (request !== seq) return;
			applyFirstPage(page.items, page.next_cursor);
			loadError = null;
		} catch {
			// Live refresh should not disturb the list the user is already viewing.
		} finally {
			finish(request);
		}
	};

	const loadInitial = async () => {
		const request = ++seq;
		loading = true;
		loadingMore = false;
		loadError = null;
		live.adoptStamp(untrack(() => getLiveStamp()));
		live.begin();
		try {
			const page = await loadPage();
			if (request !== seq) return;
			applyFirstPage(page.items, page.next_cursor);
		} catch (e) {
			if (request !== seq) return;
			loadError = e instanceof Error ? e.message : 'Failed to load';
		} finally {
			if (request === seq) loading = false;
			finish(request);
		}
	};

	const loadMore = async () => {
		if (next_cursor == null || live.busy) return;
		const request = ++seq;
		live.begin();
		loadingMore = true;
		try {
			const page = await loadPage(next_cursor);
			if (request !== seq) return;
			items = [...items, ...page.items];
			onItemsChange?.(items);
			next_cursor = page.next_cursor;
		} catch (e) {
			if (request !== seq) return;
			loadError = e instanceof Error ? e.message : 'Failed to load more';
		} finally {
			if (request === seq) loadingMore = false;
			finish(request);
		}
	};

	$effect(() => {
		void getListKey();
		// A loader can read route state even when the list key stays the same.
		void untrack(loadInitial);
	});

	$effect(() => {
		if (live.observeStamp(getLiveStamp()) === 'refresh') void untrack(refreshLatestPage);
	});

	return {
		get items() {
			return items;
		},
		get next_cursor() {
			return next_cursor;
		},
		get loading() {
			return loading;
		},
		get loadingMore() {
			return loadingMore;
		},
		get loadError() {
			return loadError;
		},
		retry: loadInitial,
		loadMore,
	};
};
