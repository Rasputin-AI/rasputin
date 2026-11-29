<script lang="ts">
	import { handleBillingBlock } from '$lib/shared/billing';
	import { ShowProjectApiKeyModal } from '$lib/shared/modals';
	import { projectSummaries } from '$lib/shared/stores';
	import type { ProjectSchema } from '~db/schemas';
	import { Input, ModalFooterActions, ModalLayout } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { createProject } from '../lib';

	const CREATE_PROJECT_FORM_ID = 'create-project-form';

	interface Props {
		onCreated: ({ project }: { project: ProjectSchema }) => void;
		onClose: () => void;
	}

	let { onClose, onCreated }: Props = $props();

	let name = $state<string>('');
	let submitting = $state<boolean>(false);
	let error = $state<string | undefined>(undefined);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		error = undefined;

		const trimmedName = name.trim();
		if (!trimmedName) {
			error = 'Project name is required';
			return;
		}

		submitting = true;
		try {
			const response = await createProject(trimmedName);

			if (!response.success || !response.project || !response.api_key) {
				if (response.billingCode) {
					onClose();
					handleBillingBlock({
						code: response.billingCode,
						message: response.errorMessage,
					});
					return;
				}

				error = response.errorMessage ?? 'Failed to create project';
				return;
			}

			const { project, api_key, dsn } = response;

			projectSummaries.add({ id: project.id, name: project.name });
			onCreated({ project });
			onClose();
			modals.show({
				title: 'Save your API key',
				ignoreClickOutside: true,
				component: ShowProjectApiKeyModal,
				componentProps: {
					project,
					apiKey: api_key,
					dsn: dsn ?? undefined,
				},
			});
		} finally {
			submitting = false;
		}
	};
</script>

<form
  id={CREATE_PROJECT_FORM_ID}
  class="contents"
  onsubmit={handleSubmit}
  novalidate
>
  <ModalLayout>
    <Input
      label="Name"
      name="name"
      placeholder="e.g. Frontend App, API Service, Worker Process"
      bind:value={name}
      {error}
      autocomplete="off"
      disabled={submitting}
    />

    {#snippet footer()}
      <ModalFooterActions
        {onClose}
        submitLabel="Create project"
        submitForm={CREATE_PROJECT_FORM_ID}
        submitDisabled={submitting}
        submitLoading={submitting}
      />
    {/snippet}
  </ModalLayout>
</form>
