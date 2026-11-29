<script lang="ts">
	import { page } from '$app/state';
	import { startSlackConnect } from '$lib/shared/slack';
	import { orgIntegrations } from '$lib/shared/stores';
	import type { SlackProjectIntegrationSchema } from '~db/schemas';
	import { PlugConnectedSvg } from '~ui/lib/assets';
	import { Button, Input } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { updateProjectSlack } from '../lib';

	interface Props {
		projectId: string;
		slackIntegration: SlackProjectIntegrationSchema | null;
		onSlackIntegrationUpdated: (integration: SlackProjectIntegrationSchema | null) => void;
	}

	let { projectId, slackIntegration, onSlackIntegrationUpdated }: Props = $props();

	let connecting = $state<boolean>(false);
	let saving = $state<boolean>(false);
	let channelId = $state<string>('');

	const isConnected = $derived(
		!$orgIntegrations.summary.loading && $orgIntegrations.summary.data?.slack.connected,
	);

	const savedChannelId = $derived(slackIntegration?.config.channel_id ?? '');
	const isDirty = $derived(channelId.trim() !== savedChannelId);

	$effect(() => {
		channelId = slackIntegration?.config.channel_id ?? '';
	});

	const startConnect = async () => {
		if (connecting) return;
		connecting = true;
		try {
			await startSlackConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};

	const handleSave = async () => {
		saving = true;
		try {
			const result = await updateProjectSlack({
				projectId,
				channel_id: channelId.trim() ? channelId.trim() : null,
			});

			if (!result.success) {
				toasts.error(result.errorMessage ?? 'Failed to save Slack settings');
				return;
			}

			toasts.success('Slack settings saved');
			onSlackIntegrationUpdated(result.slackIntegration);
		} finally {
			saving = false;
		}
	};
</script>

<section class="flex flex-col gap-3">
	<div class="flex gap-3">
		<div class="flex size-9 shrink-0 items-center justify-center rounded">
			<img alt="" src="/logos/slack-logo.svg" class="size-7" aria-hidden="true" />
		</div>

		<div class="flex min-w-0 flex-col gap-0.5 pt-0.5">
			<h3 class="font-medium text-foreground-default">Slack</h3>
			<p class="text-sm leading-relaxed text-foreground-lighter">
				Paste the channel ID where alerts should be sent.
			</p>
		</div>
	</div>

	{#if $orgIntegrations.summary.loading}
		<div class="flex w-fit items-center gap-2 pl-12">
			<div class="h-8 w-52 animate-pulse rounded-md bg-background-alternative"></div>
		</div>
	{:else if !isConnected}
		<div class="pl-12">
			<Button sm onclick={startConnect} loading={connecting}>
				{#snippet icon()}
					<PlugConnectedSvg />
				{/snippet}
				Connect Slack
			</Button>
		</div>
	{:else}
		<div class="flex w-fit flex-col gap-4 pl-12">
			<Input
				class="w-74!"
				md
				label="Channel ID"
				placeholder="e.g. C0123456789"
				bind:value={channelId}
				hint="Open the channel, click the channel name, then copy the Channel ID. Invite the Rasputin bot to private channels."
			/>
		</div>

		{#if isDirty}
			<Button class="w-fit ml-12" sm primary onclick={handleSave} loading={saving}>
				Save
			</Button>
		{/if}
	{/if}
</section>
