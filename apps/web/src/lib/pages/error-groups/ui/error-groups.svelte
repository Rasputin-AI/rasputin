<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { navigating } from '$app/state';
	import { ROUTES } from '~core/constants';
	import type { ErrorGroupListItemSchema } from '~core/data-types/error-group-list-item';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { InfiniteScroll } from '~ui/lib/components';
	import { setErrorGroupListRemoval } from '../lib/error-group-list-removal';
	import { fetchErrorGroups } from '../lib/fetch-error-groups';
	import ErrorGroupRow from './error-group-row.svelte';

	interface Props {
		projectId: string;
		errorGroupId?: string;
		environment: Environment;
		children: Snippet;
	}

	let { projectId, errorGroupId, environment, children }: Props = $props();

	let loadedErrors = $state.raw<ErrorGroupListItemSchema[]>([]);

	const removedIds = new SvelteSet<string>();
	const visibleErrors = $derived(loadedErrors.filter((error) => !removedIds.has(error.id)));

	setErrorGroupListRemoval((id) => {
		removedIds.add(id);
	});

	const loadPage = (cursor: string | undefined = undefined) =>
		fetchErrorGroups(projectId, { environment, cursor });

	$effect(() => {
		const firstError = visibleErrors[0];
		if (!errorGroupId && firstError && !navigating.to) {
			void goto(ROUTES.web.dashboard.projectErrorGroup(projectId, firstError.id), {
				replaceState: true,
				keepFocus: true,
				noScroll: true,
			});
		}
	});
</script>

<div class="flex min-h-0 flex-1">
	<nav
		aria-label="Error groups"
		class="flex min-h-0 w-2/5 max-w-[19.2rem] shrink-0 flex-col border-r border-border-default bg-background-surface-100 xl:max-w-[21.6rem]"
	>
		<h2 class="shrink-0 border-b border-border-default px-4 py-3 text-sm font-medium text-foreground-default">
			Errors
		</h2>
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
			<InfiniteScroll
				{loadPage}
				onItemsChange={(items: ErrorGroupListItemSchema[]) => (loadedErrors = items)}
				initialLoadingMessage="Loading errors…"
				class="[&>div:first-child]:p-4"
			>
				{#snippet children()}
					{#if visibleErrors.length === 0}
						<p class="px-4 py-3 text-sm text-foreground-lighter">Nothing needs attention.</p>
					{:else}
						<ul>
							{#each visibleErrors as error (error.id)}
								<li>
									<ErrorGroupRow {error} selected={error.id === errorGroupId} />
								</li>
							{/each}
						</ul>
					{/if}
				{/snippet}
			</InfiniteScroll>
		</div>
	</nav>

	{#key errorGroupId}
		<div class="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
			<div class="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
				{@render children()}
			</div>
		</div>
	{/key}
</div>
