<script lang="ts">
	import { IntegrationCard } from '$lib/shared/integration-card';
	import type { ToolkitCatalogItem } from '~core/data-types';
	import { PlugConnectedSvg, SearchSvg } from '~ui/lib/assets';
	import { Button, InfiniteScroll, Input } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { fetchToolkitCatalog } from '../lib';
	import ConnectToolkitModal from './connect-toolkit-modal.svelte';

	let search = $state('');
	let query = $state('');

	const loadPage = (cursor: string | undefined = undefined) =>
		fetchToolkitCatalog(query || undefined, cursor);

	const openConnectModal = (item: ToolkitCatalogItem) => {
		modals.show({
			title: item.name,
			subtitle: item.description ?? undefined,
			logoUrl: item.logo_url,
			className: 'max-w-2xl',
			component: ConnectToolkitModal,
			componentProps: { toolkit: item },
		});
	};

	$effect(() => {
		const nextQuery = search.trim();
		const timeout = setTimeout(() => {
			query = nextQuery;
		}, 300);
		return () => clearTimeout(timeout);
	});
</script>

<div class="flex flex-col gap-3">
	<Input sm type="search" class="max-w-64" placeholder="Search tools" bind:value={search} prefix={SearchSvg} />

	<InfiniteScroll {loadPage} listKey={query} initialLoadingMessage="Loading tools…">
		{#snippet children({ items }: { items: ToolkitCatalogItem[] })}
			{#if items.length === 0}
				<p class="text-sm text-foreground-lighter">
					{query ? 'No tools match that search' : 'No investigation tools available'}
				</p>
			{:else}
				<ul class="grid grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-1">
					{#each items as item (item.slug)}
						<li class="min-w-0">
							<IntegrationCard
								name={item.name}
								description={item.description}
								logoUrl={item.logo_url}
							>
								{#snippet action()}
									<Button sm onclick={() => openConnectModal(item)}>
										{#snippet icon()}
											<PlugConnectedSvg />
										{/snippet}
										Connect
									</Button>
								{/snippet}
							</IntegrationCard>
						</li>
					{/each}
				</ul>
			{/if}
		{/snippet}
	</InfiniteScroll>
</div>
