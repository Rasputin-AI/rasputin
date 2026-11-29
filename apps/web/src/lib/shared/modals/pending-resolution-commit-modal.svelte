<script lang="ts">
	import type { ErrorGroupPendingResolutionSchema } from '~core/data-types';
	import { isGitSha } from '~core/lib/is-git-sha';
	import { Button, Input, ModalLayout } from '~ui/lib/components';
	import { getPendingResolutionCommitMessage } from './lib/format-pending-resolution-confirm';
	import { setErrorGroupPendingResolution } from './lib/set-error-group-pending-resolution';

	interface Props {
		errorGroupId: string;
		onSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
		onClose: () => void;
	}

	let { errorGroupId, onSuccess, onClose }: Props = $props();

	let commitSha = $state('');
	let submitting = $state(false);
	let error = $state<string | null>(null);

	const message = getPendingResolutionCommitMessage();

	const handleConfirm = async () => {
		const trimmed = commitSha.trim();
		if (!isGitSha(trimmed)) {
			error = 'Enter a valid git commit SHA (7–40 hex characters).';
			return;
		}

		submitting = true;
		error = null;

		try {
			const response = await setErrorGroupPendingResolution(errorGroupId, 'commit', trimmed);
			if (!response.success || !response.result) {
				error = response.errorMessage ?? 'Could not schedule commit resolution.';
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

	<Input
		class="font-mono"
		label="Commit SHA"
		name="commitSha"
		bind:value={commitSha}
		autocomplete="off"
		placeholder="e.g. a1b2c3d"
	/>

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
