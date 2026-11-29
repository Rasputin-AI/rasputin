<script lang="ts">
	import { page } from '$app/state';
	import { startDiscordConnect } from '$lib/shared/discord';
	import { orgIntegrations } from '$lib/shared/stores';
	import type { DiscordProjectIntegrationSchema } from '~db/schemas';
	import { PlugConnectedSvg } from '~ui/lib/assets';
	import { Button, Input } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { updateProjectDiscord } from '../lib';

	interface Props {
		projectId: string;
		discordIntegration: DiscordProjectIntegrationSchema | null;
		onDiscordIntegrationUpdated: (integration: DiscordProjectIntegrationSchema | null) => void;
	}

	let { projectId, discordIntegration, onDiscordIntegrationUpdated }: Props = $props();

	let connecting = $state<boolean>(false);
	let saving = $state<boolean>(false);
	let channelId = $state<string>('');

	const isConnected = $derived(
		!$orgIntegrations.summary.loading && $orgIntegrations.summary.data?.discord.connected,
	);

	const savedChannelId = $derived(discordIntegration?.config.channel_id ?? '');

	const isDirty = $derived(channelId.trim() !== savedChannelId);

	$effect(() => {
		channelId = discordIntegration?.config.channel_id ?? '';
	});

	const startConnect = async () => {
		if (connecting) return;
		connecting = true;
		try {
			await startDiscordConnect(`${page.url.pathname}${page.url.search}`);
		} finally {
			connecting = false;
		}
	};

	const handleSave = async () => {
		saving = true;
		try {
			const result = await updateProjectDiscord({
				projectId,
				channel_id: channelId.trim() ? channelId.trim() : null,
			});

			if (!result.success) {
				toasts.error(result.errorMessage ?? 'Failed to save Discord settings');
				return;
			}

			toasts.success('Discord settings saved');
			onDiscordIntegrationUpdated(result.discordIntegration);
		} finally {
			saving = false;
		}
	};
</script>

<section class="flex flex-col gap-3">
  <div class="flex gap-3">
    <div class="flex size-9 shrink-0 items-center justify-center rounded">
      <img
        alt="discord logo"
        src="/logos/discord-logo.svg"
        class="size-7"
        aria-hidden="true"
      />
    </div>

    <div class="flex min-w-0 flex-col gap-0.5 pt-0.5">
      <h3 class="font-medium text-foreground-default">Discord</h3>
      <p class="text-sm leading-relaxed text-foreground-lighter">
        Paste the channel or thread ID where alerts should be sent.
      </p>
    </div>
  </div>

  {#if $orgIntegrations.summary.loading}
    <div class="flex w-fit items-center gap-2 pl-12">
      <div
        class="h-8 w-52 animate-pulse rounded-md bg-background-alternative"
      ></div>
    </div>
  {:else if !isConnected}
    <div class="pl-12">
      <Button sm onclick={startConnect} loading={connecting}>
        {#snippet icon()}
          <PlugConnectedSvg />
        {/snippet}
        Connect Discord
      </Button>
    </div>
  {:else}
    <div class="flex w-fit flex-col gap-4 pl-12">
      <Input
        class="w-74!"
        md
        label="Channel or thread ID"
        placeholder="e.g. 1234567890123456789"
        bind:value={channelId}
        hint="Right-click a channel or thread in Discord and copy its ID. Enable Developer Mode in Discord settings if needed."
      />
    </div>

    {#if isDirty}
      <Button
        class="w-fit ml-12"
        sm
        primary
        onclick={handleSave}
        loading={saving}
      >
        Save
      </Button>
    {/if}
  {/if}
</section>
