<script lang="ts">
	import { ShowProjectApiKeyModal } from '$lib/shared/modals';
	import type { ProjectSchema } from '~db/schemas';
	import { Input, ModalFooterActions, ModalLayout } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { createProjectApiKey } from '../lib';

	const CREATE_API_KEY_FORM_ID = 'create-project-api-key-form';

	interface Props {
		project: ProjectSchema;
		onCreated: () => void;
		onClose: () => void;
	}

	let { project, onCreated, onClose }: Props = $props();

	let name = $state<string>('');
	let submitting = $state<boolean>(false);
	let error = $state<string | undefined>(undefined);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		error = undefined;

		const trimmedName = name.trim();
		if (!trimmedName) {
			error = 'API key name is required';
			return;
		}

		submitting = true;
		try {
			const response = await createProjectApiKey({
				projectId: project.id,
				name: trimmedName,
			});

			if (!response.success || !response.api_key || !response.apiKey) {
				error = response.errorMessage ?? 'Failed to create API key';
				return;
			}

			onCreated();
			onClose();
			modals.show({
				title: 'Save your API key',
				ignoreClickOutside: true,
				component: ShowProjectApiKeyModal,
				componentProps: {
					project,
					apiKey: response.api_key,
				},
			});
		} finally {
			submitting = false;
		}
	};
</script>

<form
  id={CREATE_API_KEY_FORM_ID}
  class="contents"
  onsubmit={handleSubmit}
  novalidate
>
  <ModalLayout>
    <Input
      label="Name"
      name="name"
      placeholder="e.g. Production, CI pipeline"
      bind:value={name}
      {error}
      autocomplete="off"
      disabled={submitting}
    />

    {#snippet footer()}
      <ModalFooterActions
        {onClose}
        submitLabel="Create API key"
        submitForm={CREATE_API_KEY_FORM_ID}
        submitDisabled={submitting}
        submitLoading={submitting}
      />
    {/snippet}
  </ModalLayout>
</form>
