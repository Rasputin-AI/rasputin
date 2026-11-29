<script lang="ts">
	import { onDestroy } from 'svelte';
	import { createOrganizationWithLogo } from '$lib/pages/onboarding/lib';
	import { user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { PlusSvg } from '~ui/lib/assets';
	import { Button, Input, ModalFooterActions, ModalLayout, Tooltip } from '~ui/lib/components';
	import { completeActiveOrganizationOnboarding } from './lib/org-switcher-api';

	interface Props {
		onClose: () => void;
	}

	let { onClose }: Props = $props();

	const formId = 'create-organization-form';

	let name = $state('');
	let logo = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let error = $state<string | undefined>(undefined);
	let submitting = $state(false);
	let logoInput = $state<HTMLInputElement>();

	const selectLogo = (event: Event) => {
		const file = (event.currentTarget as HTMLInputElement).files?.[0] ?? null;
		if (!file) return;

		if (preview) URL.revokeObjectURL(preview);
		logo = file;
		preview = URL.createObjectURL(file);
	};

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		error = undefined;

		if (!name.trim()) {
			error = 'Organization name is required';
			return;
		}

		const userId = $user?.id;
		if (!userId) {
			error = 'You must be signed in.';
			return;
		}

		submitting = true;
		try {
			await createOrganizationWithLogo({ userId, name, logo });
			await completeActiveOrganizationOnboarding();
			onClose();
			window.location.assign(ROUTES.web.dashboard.root);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Failed to create organization.';
		} finally {
			submitting = false;
		}
	};

	onDestroy(() => {
		if (preview) URL.revokeObjectURL(preview);
	});
</script>

<form id={formId} class="contents" onsubmit={handleSubmit} novalidate>
	<ModalLayout>
		<div class="flex gap-4">
			<div class="flex items-end">
			<Tooltip content={preview ? 'Change organization logo' : 'Upload organization logo'}>
				<Button
					square
					class="size-12 overflow-hidden p-0"
					onclick={() => logoInput?.click()}
					disabled={submitting}
					aria-label={preview ? 'Change organization logo' : 'Upload organization logo'}
				>
					{#if preview}
						<img src={preview} alt="Organization logo preview" class="size-full object-cover" />
					{:else}
						<PlusSvg class="size-4" />
					{/if}
				</Button>
			</Tooltip>	
				<input
					id="create-organization-logo"
					type="file"
					accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
					class="hidden"
					onchange={selectLogo}
					disabled={submitting}
					bind:this={logoInput}
				/>
			</div>
			<Input
				label="Organization name"
				name="name"
				placeholder="Acme Inc."
				bind:value={name}
				{error}
				autocomplete="off"
				disabled={submitting}
			/>
		</div>

		{#snippet footer()}
			<ModalFooterActions
				{onClose}
				submitLabel="Create organization"
				submitForm={formId}
				submitDisabled={submitting}
				submitLoading={submitting}
			/>
		{/snippet}
	</ModalLayout>
</form>
