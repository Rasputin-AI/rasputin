<script lang="ts">
	import { projectSummaries } from '$lib/shared/stores';
	import type { ProjectSchema } from '~db/schemas';
	import { Button, Input, ModalLayout } from '~ui/lib/components';
	import { deleteProject } from '../lib';

	interface Props {
		project: ProjectSchema;
		onDeleted: ({ success }: { success: boolean }) => void;
		onClose: () => void;
	}

	let { project, onClose, onDeleted }: Props = $props();

	const DELETE_PROJECT_FORM_ID = 'delete-project-form';

	let submitting = $state(false);
	let error = $state<string | undefined>(undefined);
	let confirmation = $state('');

	const canDelete = $derived(confirmation.trim() === project.name);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		error = undefined;

		if (!canDelete) {
			error = 'Project name does not match';
			return;
		}

		submitting = true;
		try {
			const response = await deleteProject(project.id);

			if (!response.success) {
				error = response.errorMessage ?? 'Failed to delete project';
				return;
			}

			projectSummaries.remove(project.id);
			onDeleted({ success: response.success });
			onClose();
		} finally {
			submitting = false;
		}
	};
</script>

<form id={DELETE_PROJECT_FORM_ID} class="contents" onsubmit={handleSubmit} novalidate>
	<ModalLayout>
		<div class="flex flex-col gap-4">
			<div
				class="rounded-md border border-destructive-default/25 bg-destructive-default/5 px-3.5 py-3 text-sm leading-body text-foreground-light"
			>
				<p>
					This will permanently delete
					<span class="font-medium text-foreground-default">{project.name}</span>. All data
					associated with this project will be lost. This action cannot be undone.
				</p>
			</div>

			<p class="text-sm leading-body text-foreground-light">
				To confirm, type <span class="font-medium text-foreground-default">{project.name}</span>
				below.
			</p>

			<Input
				label="Project name"
				name="confirmation"
				placeholder={project.name}
				bind:value={confirmation}
				{error}
				autocomplete="off"
				disabled={submitting}
			/>
		</div>

		{#snippet footer()}
			<div class="flex flex-wrap items-center justify-end gap-2">
				<Button type="button" onclick={onClose} disabled={submitting}>Cancel</Button>
				<Button
					type="submit"
					destructive
					form={DELETE_PROJECT_FORM_ID}
					disabled={submitting || !canDelete}
					loading={submitting}
				>
					Delete project
				</Button>
			</div>
		{/snippet}
	</ModalLayout>
</form>
