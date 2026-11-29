<script lang="ts">
	import { orgToolkitConnections } from '$lib/shared/stores';
	import type { OrganizationToolkitConnectionSummary } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { disconnectToolkit } from '../lib';

	interface Props {
		connection: OrganizationToolkitConnectionSummary;
		onClose: () => void;
	}

	let { connection, onClose }: Props = $props();

	let disconnecting = $state(false);
	let error = $state<string | undefined>(undefined);

	const handleDisconnect = async () => {
		error = undefined;
		disconnecting = true;

		try {
			const result = await disconnectToolkit(connection.id);

			if (!result.success) {
				error = result.errorMessage ?? 'Failed to disconnect investigation tool';
				return;
			}

			await orgToolkitConnections.load();
			toasts.success(`${connection.display_name} disconnected`);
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
				<span class="font-medium text-foreground-default">{connection.display_name}</span>
				from your organization. Projects that enabled this tool for investigations will lose access.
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
				Disconnect
			</Button>
		</div>
	{/snippet}
</ModalLayout>
