<script lang="ts">
	import { type Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { setActiveOrganization } from '$lib/layouts/dashboard-layout/lib/org-switcher-api';
	import { user } from '$lib/shared/stores';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let syncing = $state(false);
	let errorMessage = $state<string | null>(null);
	let syncRequest = 0;

	const syncOrganization = async (organizationId: string | undefined) => {
		const request = ++syncRequest;
		const activeId = $user?.organization?.id;
		if (!organizationId || !activeId || organizationId === activeId) {
			errorMessage = null;
			syncing = false;
			return;
		}

		syncing = true;

		try {
			await setActiveOrganization(organizationId);
			await user.refresh();
			if (request !== syncRequest) return;
			errorMessage = null;
		} catch (error: unknown) {
			if (request !== syncRequest) return;
			errorMessage = error instanceof Error ? error.message : 'Failed to switch organization';
		} finally {
			if (request === syncRequest) syncing = false;
		}
	};

	afterNavigate(() => {
		void syncOrganization(page.params.organizationId);
	});
</script>

{#if errorMessage}
	<p class="flex grow items-center justify-center py-10 text-center text-sm text-error">
		{errorMessage}
	</p>
{:else if syncing}
	<div class="flex grow items-center justify-center gap-2 py-10 text-sm text-foreground-light">
		<LoadingSpinnerSvg />
		<span>Switching organization…</span>
	</div>
{:else}
	{@render children()}
{/if}
