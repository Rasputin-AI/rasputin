<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { LoadingSpinnerSvg } from '../../../assets/index.ts';
	import Button from '../../button.svelte';
	import { attachInfiniteScrollSentinel } from '../lib/attach-infinite-scroll-sentinel.ts';
	import {
		createInfiniteScrollPager,
		type InfiniteScrollLoadPage,
	} from '../lib/create-infinite-scroll-pager.svelte';

	interface Props {
		loadPage: InfiniteScrollLoadPage<T>;
		children: Snippet<[{ items: T[] }]>;
		class?: string;
		initialLoadingMessage?: string;
		loadMoreSpinner?: Snippet;
		/** IntersectionObserver rootMargin. `0px` loads the next page only when the sentinel enters view. */
		rootMargin?: string;
		/** When this value changes, the list resets and loads the first page again (e.g. search text). */
		listKey?: unknown;
		/** When this changes after the first page loads, reload the first page and reset the cursor. */
		liveStamp?: unknown;
		onItemsChange?: (items: T[]) => void;
	}

	let {
		loadPage,
		children,
		class: className = '',
		initialLoadingMessage = 'Loading…',
		loadMoreSpinner,
		rootMargin = '0px',
		listKey,
		liveStamp,
		onItemsChange,
	}: Props = $props();

	const pager = createInfiniteScrollPager<T>({
		loadPage: (cursor) => loadPage(cursor),
		getListKey: () => listKey,
		getLiveStamp: () => liveStamp,
		onItemsChange: (next) => onItemsChange?.(next),
	});

	function infiniteScrollSentinel(node: HTMLElement) {
		if (pager.next_cursor == null || pager.loading || pager.loadingMore) return;
		return attachInfiniteScrollSentinel(node, rootMargin, () => void pager.loadMore());
	}
</script>

<div class={['min-h-0 w-full', className]}>
	{#if pager.loading}
		<div class="flex items-center gap-2 text-sm">
			<LoadingSpinnerSvg class="size-3.5" />
			<p>{initialLoadingMessage}</p>
		</div>
	{:else if pager.loadError}
		<div class="flex h-full items-center justify-center gap-2 text-error">
			<p>{pager.loadError}</p>
			<Button sm onclick={() => void pager.retry()}>Try again</Button>
		</div>
	{:else}
		{@render children({ items: pager.items })}

		{#if pager.next_cursor != null}
			<div
				class={['flex items-center justify-center', pager.loadingMore ? 'min-h-12 py-4' : 'h-px']}
				aria-hidden="true"
				{@attach infiniteScrollSentinel}
			>
				{#if pager.loadingMore}
					{#if loadMoreSpinner}
						{@render loadMoreSpinner()}
					{:else}
						<LoadingSpinnerSvg />
					{/if}
				{/if}
			</div>
		{/if}
	{/if}
</div>
