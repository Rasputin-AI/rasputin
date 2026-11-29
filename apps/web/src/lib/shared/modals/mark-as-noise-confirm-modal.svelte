<script lang="ts">
	import { markErrorGroupAsNoise } from '$lib/pages/error-group/lib/mark-error-group-as-noise';
	import type { InvestigationActionResultSchema } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';

	interface Props {
		errorGroupId: string;
		onSuccess: (input: { result: InvestigationActionResultSchema }) => void;
		onClose: () => void;
	}

	let { errorGroupId, onSuccess, onClose }: Props = $props();
	let submitting = $state<boolean>(false);
	let error = $state<string | null>(null);

	const handleConfirm = async () => {
		if (submitting) return;
		submitting = true;
		error = null;

		try {
			const response = await markErrorGroupAsNoise(errorGroupId);
			if (!response.success || !response.result) {
				error = response.errorMessage ?? 'Could not mark this error as noise.';
				return;
			}

			onSuccess({ result: response.result });
			onClose();
		} catch {
			error = 'Could not mark this error as noise. Please try again.';
		} finally {
			submitting = false;
		}
	};
</script>

<ModalLayout>
	<p class="text-sm leading-relaxed text-foreground-light">
		You will no longer receive alerts for this specific error once it is marked as noise.
		Any scheduled resolution will also be canceled.
	</p>

	{#if error}
		<p class="text-sm text-error" role="alert">{error}</p>
	{/if}

	{#snippet footer()}
		<div class="flex flex-wrap items-center justify-end gap-2">
			<Button onclick={onClose} disabled={submitting}>Cancel</Button>
			<Button primary loading={submitting} onclick={handleConfirm}>Mark as noise</Button>
		</div>
	{/snippet}
</ModalLayout>
