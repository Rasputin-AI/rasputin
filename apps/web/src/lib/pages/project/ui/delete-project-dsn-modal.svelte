<script lang="ts">
	import type { ProjectDsnSummary } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { deleteProjectDsn } from '../lib';

	interface Props {
		projectId: string;
		dsn: ProjectDsnSummary;
		onDeleted: () => void;
		onClose: () => void;
	}

	let { projectId, dsn, onDeleted, onClose }: Props = $props();

	let deleting = $state(false);
	let error = $state<string | undefined>(undefined);

	const handleDelete = async () => {
		error = undefined;
		deleting = true;
		try {
			const result = await deleteProjectDsn(projectId, dsn.id);
			if (!result.success) {
				error = result.errorMessage ?? 'Failed to delete DSN';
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
				Applications still using this DSN will stop sending events. Create a replacement and update
				those apps before you delete this one.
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
				Delete DSN
			</Button>
		</div>
	{/snippet}
</ModalLayout>
