<script lang="ts">
	import { manualResolveErrorGroup } from '$lib/pages/error-group/lib/manual-resolve-error-group';
	import type { InvestigationActionResultSchema } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { getManualResolveConfirmMessage } from './lib/format-manual-resolve-confirm';

	interface Props {
		errorGroupId: string;
		onSuccess: (input: { result: InvestigationActionResultSchema }) => void;
		onClose: () => void;
	}

	let { errorGroupId, onSuccess, onClose }: Props = $props();

	let resolving = $state<boolean>(false);
	let error = $state<string | null>(null);

	const message = $derived(getManualResolveConfirmMessage());

	const handleConfirm = async () => {
		resolving = true;
		error = null;

		try {
			const response = await manualResolveErrorGroup(errorGroupId);
			if (!response.success || !response.result) {
				error = response.errorMessage ?? 'Could not mark as resolved.';
				return;
			}

			onSuccess({ result: response.result });
			onClose();
		} finally {
			resolving = false;
		}
	};
</script>

<ModalLayout>
	<p class="text-sm leading-relaxed text-foreground-light">{message}</p>

	{#if error}
		<p class="text-sm text-error" role="alert">{error}</p>
	{/if}

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button onclick={onClose} disabled={resolving}>Cancel</Button>
			<Button primary loading={resolving} onclick={handleConfirm}>Mark resolved</Button>
		</div>
	{/snippet}
</ModalLayout>
