<script lang="ts">
	import {
		buildDocumentationTocPath,
		getDocumentationTocClipBounds,
		measureDocumentationTocPositions,
	} from '$lib/layouts/documentation-layout/build-documentation-toc-path';
	import { observeVisibleHeadings } from '$lib/layouts/documentation-layout/observe-visible-headings';
	import { scrollToDocumentationHeading } from '$lib/layouts/documentation-layout/scroll-to-documentation-heading';
	import { Menu2Svg } from '~ui/lib/assets';
	import type { OnThisPageItem } from './on-this-page-item';
	import OnThisPageTrack from './on-this-page-track.svelte';

	interface Props {
		items: OnThisPageItem[];
		contentRoot?: HTMLElement;
		scrollRootSelector: string;
	}

	let { items, contentRoot, scrollRootSelector }: Props = $props();

	let listRoot = $state<HTMLElement>();
	let observedVisibleIds = $state<Set<string> | null>(null);
	let trackHeight = $state(0);
	let trackPath = $state('');
	let targetTrackTop = $state(0);
	let targetTrackBottom = $state(0);
	let hasInitialReveal = $state(false);

	const headingIds = $derived(items.map((item) => item.id));
	const visibleIds = $derived(observedVisibleIds ?? new Set<string>());
	const displayTrackTop = $derived(hasInitialReveal ? targetTrackTop : 0);
	const displayTrackBottom = $derived(hasInitialReveal ? targetTrackBottom : 0);

	const updateTrack = () => {
		if (!listRoot) return;

		trackHeight = listRoot.offsetHeight;
		const positions = measureDocumentationTocPositions(listRoot, items);
		trackPath = buildDocumentationTocPath(positions);
		const bounds = getDocumentationTocClipBounds(positions, visibleIds, items);
		if (bounds) {
			targetTrackTop = bounds.top;
			targetTrackBottom = bounds.bottom;
		}
	};

	$effect(() => {
		items;
		observedVisibleIds = null;
		hasInitialReveal = false;
		targetTrackTop = 0;
		targetTrackBottom = 0;
	});

	$effect(() => {
		items;
		visibleIds;
		listRoot;
		updateTrack();
	});

	$effect(() => {
		if (hasInitialReveal || observedVisibleIds === null || targetTrackBottom === 0) return;

		const frame = requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				hasInitialReveal = true;
			});
		});

		return () => cancelAnimationFrame(frame);
	});

	$effect(() => {
		if (!listRoot) return;

		const resizeObserver = new ResizeObserver(updateTrack);
		resizeObserver.observe(listRoot);
		return () => resizeObserver.disconnect();
	});

	$effect(() => {
		if (!contentRoot || headingIds.length === 0) return;

		const scrollRoot = document.querySelector<HTMLElement>(scrollRootSelector);
		if (!scrollRoot) return;

		return observeVisibleHeadings(contentRoot, headingIds, scrollRoot, (ids) => {
			observedVisibleIds = ids;
		});
	});

	const handleSectionClick = (event: MouseEvent, id: string) => {
		if (!contentRoot) return;
		event.preventDefault();
		scrollToDocumentationHeading(contentRoot, id);
	};
</script>

{#if items.length > 0}
	<nav aria-label="On this page" class="max-h-[calc(100vh-4.5rem)] overflow-y-auto pb-6">
		<p class="mb-4 flex items-center gap-2 text-sm text-foreground-light">
			<Menu2Svg />
			On this page
		</p>

		<div class="relative pl-6">
			{#if trackPath && trackHeight > 0}
				<OnThisPageTrack
					{trackHeight}
					{trackPath}
					trackTop={displayTrackTop}
					trackBottom={displayTrackBottom}
				/>
			{/if}

			<ul bind:this={listRoot} class="relative m-0 list-none p-0">
				{#each items as item (item.id)}
					{@const highlighted = observedVisibleIds !== null && visibleIds.has(item.id)}
					<li class={{ 'pl-3.5': item.depth === 1 }}>
						<a
							href={`#${item.id}`}
							data-toc-id={item.id}
							class={[
								'relative block py-1 text-sm leading-snug transition-colors duration-250',
								highlighted
									? 'font-medium text-foreground-default'
									: 'text-foreground-lighter hover:text-foreground-default',
							]}
							aria-current={highlighted && visibleIds.size === 1 ? 'location' : undefined}
							onclick={(event) => handleSectionClick(event, item.id)}
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</nav>
{/if}
