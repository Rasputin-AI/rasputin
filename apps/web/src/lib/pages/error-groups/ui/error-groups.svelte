<script lang="ts">
	import { selectedEnvironment } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import type { ErrorGroupListItemSchema } from '~core/data-types';
	import { InfiniteScroll, Wrapper } from '~ui/lib/components';
	import { fetchErrorGroups } from '../lib';
	import { ErrorGroupRow } from '.';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	const environment = $derived($selectedEnvironment);
	const listKey = $derived(`${projectId}:${environment}`);
	const headerCellClass = 'border-b border-border-default pb-2 font-medium';

	const loadPage = (cursor: string | undefined = undefined) =>
		fetchErrorGroups(projectId, { environment, cursor });
</script>

<Wrapper
  contained
  class="no-scrollbar flex h-full min-h-0 flex-col pt-12 pb-6"
>
  <div class="flex w-full flex-col">
    <div class="mb-5 flex items-center justify-between gap-4">
      <h1 class="text-2xl font-medium tracking-tight text-foreground-default">
        Errors
      </h1>
    </div>

    <InfiniteScroll
      {loadPage}
      listKey={listKey}
      initialLoadingMessage="Loading errors…"
    >
		{#snippet children({ items }: { items: ErrorGroupListItemSchema[] })}
        {#if items.length === 0}
          <p class="text-sm text-foreground-lighter">
            Nothing needs attention.
          </p>
        {:else}
          <table class="w-full table-fixed border-separate border-spacing-0">
            <thead>
              <tr class="text-left text-xs text-foreground-lighter">
                <th class="pl-3 {headerCellClass}">Error</th>
                <th class="w-40 px-4 {headerCellClass}">Status</th>
                <th class="w-24 pr-3 pl-4 text-right {headerCellClass}">Created</th>
              </tr>
            </thead>
            <tbody
              class="[&_tr:not(:first-child)_td]:border-t [&_td]:border-border-default"
            >
              {#each items as error (error.id)}
                <!-- svelte-ignore node_invalid_placement_ssr -->
                <a
                  class="contents"
                  href={ROUTES.web.dashboard.projectErrorGroup(projectId, error.id)}
                >
                  <ErrorGroupRow {error} />
                </a>
              {/each}
            </tbody>
          </table>
        {/if}
      {/snippet}
    </InfiniteScroll>
  </div>
</Wrapper>
