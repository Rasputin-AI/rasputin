<script lang="ts">
	import { onMount } from 'svelte';
	import { IntegrationCard } from '$lib/shared/integration-card';
	import { orgToolkitConnections } from '$lib/shared/stores';
	import type { OrganizationToolkitConnectionSummary } from '~core/data-types';
	import { PlugOffSvg } from '~ui/lib/assets';
	import { Button, Tooltip } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import DisconnectToolkitConnectionModal from './disconnect-toolkit-connection-modal.svelte';
	import OrgInvestigationToolsCatalog from './org-investigation-tools-catalog.svelte';

	const connections = $derived($orgToolkitConnections.data ?? []);

	const openDisconnectModal = (connection: OrganizationToolkitConnectionSummary) => {
		modals.show({
			title: 'Disconnect investigation tool',
			component: DisconnectToolkitConnectionModal,
			componentProps: { connection },
		});
	};

	onMount(() => {
		void orgToolkitConnections.load();
	});
</script>

<div class="flex flex-col gap-10">
	{#if $orgToolkitConnections.loading}
		<section class="flex flex-col gap-4">
			<h2 class="text-lg font-medium text-foreground-default">Connected tools</h2>
			<div class="grid grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-1">
				<div class="h-16 animate-pulse rounded-xl bg-background-alternative"></div>
				<div class="h-16 animate-pulse rounded-xl bg-background-alternative"></div>
				<div class="h-16 animate-pulse rounded-xl bg-background-alternative"></div>
			</div>
		</section>
	{:else if $orgToolkitConnections.errorMessage}
		<p class="text-sm text-error" role="alert">{$orgToolkitConnections.errorMessage}</p>
	{:else if connections.length > 0}
		<section class="flex flex-col gap-4">
			<h2 class="text-lg font-medium text-foreground-default">Connected tools</h2>
			<ul class="grid grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-1">
				{#each connections as connection (connection.id)}
					<li class="min-w-0">
						<IntegrationCard
							name={connection.display_name}
							description={connection.display_name === connection.toolkit_name
								? connection.description
								: connection.toolkit_name}
							logoUrl={connection.logo_url}
						>
							{#snippet action()}
								<Button sm destructive onclick={() => openDisconnectModal(connection)}>
									{#snippet icon()}
										<PlugOffSvg />
									{/snippet}
									Disconnect
								</Button>
							{/snippet}
						</IntegrationCard>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="flex flex-col gap-4">
		<div>
			<div class="flex items-center gap-1.5">
				<h2 class="text-lg font-medium text-foreground-default">All tools</h2>
				<Tooltip
					content="Prefer the MCP version when available. It typically gives agents more capabilities and lets you control access (like Read/Write permissions)."
				/>
			</div>
			<p class="mt-1 text-sm text-foreground-light">
				Connect tools the investigation agent can use on your projects
			</p>
		</div>

		<OrgInvestigationToolsCatalog />
	</section>
</div>
