<script lang="ts">
	import type { ErrorGroupPendingResolutionSchema } from '~core/data-types';
	import { Button, ModalLayout } from '~ui/lib/components';
	import { getPendingResolutionNextReleaseMessage } from './lib/format-pending-resolution-confirm';
	import { setErrorGroupPendingResolution } from './lib/set-error-group-pending-resolution';

	interface Props {
		errorGroupId: string;
		onSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
		onClose: () => void;
	}

	let { errorGroupId, onSuccess, onClose }: Props = $props();

	let submitting = $state(false);
	let error = $state<string | null>(null);

	const message = getPendingResolutionNextReleaseMessage();

	const handleConfirm = async () => {
		submitting = true;
		error = null;

		try {
			const response = await setErrorGroupPendingResolution(errorGroupId, 'next_deploy');
			if (!response.success || !response.result) {
				error = response.errorMessage ?? 'Could not schedule next deploy resolution.';
				return;
			}

			onSuccess({ result: response.result });
			onClose();
		} finally {
			submitting = false;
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
			<Button onclick={onClose} disabled={submitting}>Cancel</Button>
			<Button primary loading={submitting} onclick={handleConfirm}>Confirm</Button>
		</div>
	{/snippet}
</ModalLayout>
