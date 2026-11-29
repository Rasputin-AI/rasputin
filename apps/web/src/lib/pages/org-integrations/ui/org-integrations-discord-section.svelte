<script lang="ts">
	import { page } from '$app/state';
	import { type DiscordStatus, startDiscordConnect } from '$lib/shared/discord';
	import { PlugConnectedSvg, PlugOffSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { getNameInitials } from '~utils/string';
	import DisconnectDiscordIntegrationModal from './disconnect-discord-integration-modal.svelte';

	interface Props {
		loading: boolean;
		loadingSkeletonCount: number;
		status: DiscordStatus | null;
	}

	let { loading, loadingSkeletonCount, status }: Props = $props();
	let connecting = $state(false);

	const connection = $derived(status?.connections[0] ?? null);

	const startConnect = async () => {
		if (connecting) return;
		connecting = true;
		try {
			await startDiscordConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};

	const openDisconnectModal = () => {
		if (!connection) return;

		modals.show({
			title: 'Disconnect Discord',
			component: DisconnectDiscordIntegrationModal,
			componentProps: {
				connection,
			},
		});
	};
</script>

<section class="flex flex-col gap-4">
	<div class="flex items-center gap-3">
		<div class="flex size-9 shrink-0 items-center justify-center rounded">
			<img
				alt="discord logo"
				src="/logos/discord-logo.svg"
				class="size-6"
				aria-hidden="true"
			/>
		</div>
		<div class="min-w-0">
			<h3 class="font-medium text-foreground-default">Discord</h3>
			<p class="text-sm text-foreground-lighter">Send production alerts to your Discord server</p>
		</div>
	</div>

	{#if loading}
		<div class="flex flex-col gap-3 pl-12">
			{#each Array.from({ length: loadingSkeletonCount }) as _, index (index)}
				<div class="h-9 w-48 animate-pulse rounded-full bg-background-alternative"></div>
			{/each}
		</div>
	{:else if connection}
		<div class="flex min-w-0 items-center gap-3 pl-12">
			{#if connection.icon_url}
				<img
					src={connection.icon_url}
					alt=""
					class="size-8 shrink-0 rounded-md"
				/>
			{:else}
				<div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#5865F2] text-xs font-semibold text-white">
					{getNameInitials(connection.guild_name)}
				</div>
			{/if}
			<p class="truncate text-sm font-medium text-foreground-default">{connection.guild_name}</p>
		</div>
		<div class="pl-12">
			<Button sm destructive onclick={openDisconnectModal}>
				{#snippet icon()}
					<PlugOffSvg />
				{/snippet}
				Disconnect
			</Button>
		</div>
	{:else}
		<div class="pl-12">
			<Button sm onclick={startConnect} loading={connecting}>
				{#snippet icon()}
					<PlugConnectedSvg />
				{/snippet}
				Connect Discord
			</Button>
		</div>
	{/if}
</section>
