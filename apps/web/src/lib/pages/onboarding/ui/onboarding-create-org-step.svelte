<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { organizationUsage, user } from '$lib/shared/stores';
	import { PlusSvg } from '~ui/lib/assets';
	import { Button, Input, Tooltip } from '~ui/lib/components';
	import { createOrganizationWithLogo, getOnboardingStepUrl, ONBOARDING_STEP } from '../lib';

	let name = $state<string>('');
	let logo = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let error = $state<string | null>(null);
	let submitting = $state(false);
	let organizationLogoInput = $state<HTMLInputElement>();

	const selectLogo = (event: Event) => {
		const target = event.currentTarget;
		if (!(target instanceof HTMLInputElement)) return;
		const file = target.files?.[0] ?? null;
		if (!file) return;

		if (preview) URL.revokeObjectURL(preview);

		logo = file;
		preview = URL.createObjectURL(file);
	};

	const selectAnotherLogo = () => organizationLogoInput?.click();

	const submit = async (event: SubmitEvent) => {
		event.preventDefault();
		error = null;
		if (!name.trim()) {
			error = 'Organization name and logo are required.';
			return;
		}

		submitting = true;
		try {
			const userId = $user?.id;
			if (!userId) throw new Error('You must be signed in.');
			await createOrganizationWithLogo({ userId, name, logo });
			await organizationUsage.load();
			await user.refresh();

			await goto(getOnboardingStepUrl(ONBOARDING_STEP.integrations));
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

<form class="flex w-full max-w-xl flex-col gap-8" onsubmit={submit} novalidate>
	<div class="flex flex-col gap-2">
		<p class="text-sm text-foreground-lighter">Step 1 of 4</p>
		<h1 class="text-2xl font-medium text-foreground-default">Create your organization</h1>
	</div>

	<div class="flex flex-col gap-5">
		<div class="flex gap-4">
			<div class="flex items-end">
				<Tooltip content={preview ? 'Change organization logo' : 'Upload organization logo'}>
					<Button
						square
						class="size-12 overflow-hidden p-0"
						onclick={selectAnotherLogo}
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
					id="organization-logo"
					type="file"
					accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
					class="hidden"
					onchange={selectLogo}
					disabled={submitting}
					bind:this={organizationLogoInput}
				/>
			</div>
			<Input label="Organization name" name="name" placeholder="Acme Inc." bind:value={name} disabled={submitting} />
		</div>
		{#if error}<p class="text-sm text-error">{error}</p>{/if}
		<Button class="ml-auto w-fit" primary type="submit" loading={submitting}>Create organization</Button>
	</div>
</form>
