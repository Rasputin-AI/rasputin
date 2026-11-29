<script lang="ts">
	import { onMount } from 'svelte';
	import { orgToolkitConnections, user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { fetchProjectToolkitBindings } from '../lib';
	import { ProjectToolkitBindingRow } from '.';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	let bindingsLoading = $state(true);
	let bindingsError = $state<string | null>(null);
	let boundIds = $state<string[]>([]);

	const connections = $derived($orgToolkitConnections.data ?? []);
	const orderedConnections = $derived([
		...connections.filter((connection) => boundIds.includes(connection.id)),
		...connections.filter((connection) => !boundIds.includes(connection.id)),
	]);
	const loading = $derived($orgToolkitConnections.loading || bindingsLoading);
	const errorMessage = $derived($orgToolkitConnections.errorMessage ?? bindingsError);
	const orgIntegrationsHref = $derived(
		$user?.organization?.id
			? ROUTES.web.dashboard.orgIntegrations($user.organization.id)
			: undefined,
	);

	const setBound = (connectionId: string, bound: boolean) => {
		boundIds = bound ? [...boundIds, connectionId] : boundIds.filter((id) => id !== connectionId);
	};

	onMount(async () => {
		void orgToolkitConnections.load();

		const result = await fetchProjectToolkitBindings(projectId);
		if (result.success) {
			boundIds = result.bindings.map((binding) => binding.organization_toolkit_connection_id);
			bindingsError = null;
		} else {
			bindingsError = result.errorMessage ?? 'Failed to load investigation tools';
		}
		bindingsLoading = false;
	});
</script>

<section class="flex flex-col gap-4">
	<div>
		<h2 class="text-lg font-medium text-foreground-default">Connected tools</h2>
		<p class="mt-1 text-sm text-foreground-light">
			Enable org-connected tools for this project's investigations.
		</p>
	</div>

	{#if loading}
		<div class="h-16 animate-pulse rounded-xl bg-background-alternative"></div>
	{:else if errorMessage}
		<p class="text-sm text-error" role="alert">{errorMessage}</p>
	{:else if connections.length === 0}
		<p class="text-sm text-foreground-lighter">
			{#if orgIntegrationsHref}
				Connect investigation tools from
				<a href={orgIntegrationsHref} class="font-medium text-brand-link hover:underline">
					organization Integrations
				</a>, then enable them here.
			{:else}
				Connect investigation tools from organization Integrations, then enable them here.
			{/if}
		</p>
	{:else}
		<ul class="grid grid-cols-3 gap-3 lg:grid-cols-2 md:grid-cols-1">
			{#each orderedConnections as connection (connection.id)}
				<ProjectToolkitBindingRow
					{projectId}
					{connection}
					bound={boundIds.includes(connection.id)}
					onBoundChange={(bound) => setBound(connection.id, bound)}
				/>
			{/each}
		</ul>
	{/if}
</section>
