<script lang="ts">
	import { page } from '$app/state';
	import { type SlackStatus, startSlackConnect } from '$lib/shared/slack';
	import { PlugConnectedSvg, PlugOffSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import DisconnectSlackIntegrationModal from './disconnect-slack-integration-modal.svelte';

	interface Props {
		loading: boolean;
		loadingSkeletonCount: number;
		status: SlackStatus | null;
	}

	let { loading, loadingSkeletonCount, status }: Props = $props();

	let connecting = $state<boolean>(false);
	const connection = $derived(status?.connections[0] ?? null);

	const startConnect = async () => {
		if (connecting) return;
		connecting = true;
		try {
			await startSlackConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};

	const openDisconnectModal = () => {
		if (!connection) return;

		modals.show({
			title: 'Disconnect Slack',
			component: DisconnectSlackIntegrationModal,
			componentProps: {
				connection,
			},
		});
	};
</script>

<section class="flex flex-col gap-4">
	<div class="flex items-center gap-3">
		<div class="flex size-9 shrink-0 items-center justify-center rounded">
			<img alt="" src="/logos/slack-logo.svg" class="size-6" aria-hidden="true" />
		</div>
		<div class="min-w-0">
			<h3 class="font-medium text-foreground-default">Slack</h3>
			<p class="text-sm text-foreground-lighter">Send production alerts to your Slack workspace</p>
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
			<p class="truncate text-sm font-medium text-foreground-default">{connection.team_name}</p>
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
				Connect Slack
			</Button>
		</div>
	{/if}
</section>
