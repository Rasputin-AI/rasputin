<script lang="ts">
	import { disconnectSlack } from '$lib/shared/slack';
	import { orgIntegrations } from '$lib/shared/stores';
	import type { SlackInstallationSummary } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';

	interface Props {
		connection: SlackInstallationSummary;
		onClose: () => void;
	}

	let { connection, onClose }: Props = $props();

	let disconnecting = $state<boolean>(false);
	let error = $state<string | undefined>(undefined);

	const handleDisconnect = async () => {
		error = undefined;
		disconnecting = true;

		try {
			const result = await disconnectSlack(connection.id);

			if (!result.success) {
				error = result.errorMessage ?? 'Failed to disconnect Slack';
				return;
			}

			await Promise.all([orgIntegrations.loadSummary(), orgIntegrations.loadDetails()]);
			toasts.success('Slack disconnected');
			onClose();
		} finally {
			disconnecting = false;
		}
	};
</script>

<ModalLayout>
	<div class="flex flex-col gap-4">
		<div
			class="rounded-md border border-destructive-default/25 bg-destructive-default/5 px-3.5 py-3 text-sm leading-body text-foreground-light"
		>
			<p>
				This will disconnect
				<span class="font-medium text-foreground-default">{connection.team_name}</span>
				from your organization. Project alert settings linked to this workspace will also be
				removed.
			</p>
		</div>

		{#if error}
			<p class="text-sm text-destructive-default" role="alert">{error}</p>
		{/if}
	</div>

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button type="button" onclick={onClose} disabled={disconnecting}>Cancel</Button>
			<Button
				destructive
				onclick={handleDisconnect}
				disabled={disconnecting}
				loading={disconnecting}
			>
				Disconnect Slack
			</Button>
		</div>
	{/snippet}
</ModalLayout>
