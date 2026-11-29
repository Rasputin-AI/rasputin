<script lang="ts">
	import type { ProjectApiKeySummary } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { deleteProjectApiKey } from '../lib';

	interface Props {
		projectId: string;
		apiKey: ProjectApiKeySummary;
		onDeleted: () => void;
		onClose: () => void;
	}

	let { projectId, apiKey, onDeleted, onClose }: Props = $props();

	let deleting = $state<boolean>(false);
	let error = $state<string | undefined>(undefined);

	const handleDelete = async () => {
		error = undefined;
		deleting = true;

		try {
			const result = await deleteProjectApiKey(projectId, apiKey.id);

			if (!result.success) {
				error = result.errorMessage ?? 'Failed to delete API key';
				return;
			}

			onDeleted();
			onClose();
		} finally {
			deleting = false;
		}
	};
</script>

<ModalLayout>
	<div class="flex flex-col gap-4">
		<div
			class="rounded-md border border-destructive-default/25 bg-destructive-default/5 px-3.5 py-3 text-sm leading-body text-foreground-light"
		>
			<p>
				This will permanently revoke
				<span class="font-medium text-foreground-default">{apiKey.name}</span>. Any services using
				this key will stop working immediately.
			</p>
		</div>

		{#if error}
			<p class="text-sm text-destructive-default" role="alert">{error}</p>
		{/if}
	</div>

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button type="button" onclick={onClose} disabled={deleting}>Cancel</Button>
			<Button destructive onclick={handleDelete} disabled={deleting} loading={deleting}>
				Delete API key
			</Button>
		</div>
	{/snippet}
</ModalLayout>
