<script lang="ts">
	import { Button } from '..';

	interface Props {
		onClose: () => void;
		submitLabel: string;
		cancelLabel?: string;
		onCancel?: () => void;
		submitForm?: string;
		submitDisabled?: boolean;
		submitLoading?: boolean;
		hideCancel?: boolean;
	}

	let {
		onClose,
		submitLabel,
		cancelLabel = 'Cancel',
		onCancel,
		submitForm,
		submitDisabled = false,
		submitLoading = false,
		hideCancel = false,
	}: Props = $props();

	const handleCancel = () => (onCancel ?? onClose)();
</script>

<div class="flex flex-wrap items-center justify-end gap-2">
	{#if !hideCancel}
		<Button type="button" onclick={handleCancel}>{cancelLabel}</Button>
	{/if}
	<Button type="submit" primary form={submitForm} disabled={submitDisabled} loading={submitLoading}>
		{submitLabel}
	</Button>
</div>
