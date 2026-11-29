<script lang="ts">
	import { onMount } from 'svelte';
	import { user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { CheckSvg, DirectionSvg, LoadingSpinnerSvg, PlusSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { toasts } from '~ui/lib/toasts';
	import { getNameInitials } from '~utils/string';
	import CreateOrganizationModal from './create-organization-modal.svelte';
	import {
		type ListedOrganization,
		listUserOrganizations,
		setActiveOrganization,
	} from './lib/org-switcher-api';

	let open = $state(false);
	let loading = $state(true);
	let switchingId = $state<string | null>(null);
	let organizations = $state.raw<ListedOrganization[]>([]);
	let buttonEl = $state<HTMLButtonElement>();

	const activeOrganization = $derived($user?.organization);
	const activeName = $derived(activeOrganization?.name ?? 'Organization');
	const orgHomeHref = $derived(
		activeOrganization?.id
			? ROUTES.web.dashboard.org(activeOrganization.id)
			: ROUTES.web.dashboard.root,
	);

	const switchOrganization = async (organizationId: string) => {
		if (organizationId === activeOrganization?.id) {
			open = false;
			return;
		}

		switchingId = organizationId;
		try {
			await setActiveOrganization(organizationId);
			window.location.assign(ROUTES.web.dashboard.org(organizationId));
		} catch (error: unknown) {
			switchingId = null;
			toasts.error(error instanceof Error ? error.message : 'Failed to switch organization');
		}
	};

	const openCreateModal = () => {
		open = false;
		modals.show({
			title: 'Create organization',
			component: CreateOrganizationModal,
		});
	};

	onMount(async () => {
		try {
			organizations = await listUserOrganizations();
		} catch (error: unknown) {
			toasts.error(error instanceof Error ? error.message : 'Failed to load organizations');
		} finally {
			loading = false;
		}
	});
</script>

{#snippet orgFace(name: string, logo: string | null | undefined)}
	{#if logo}
		<img src={logo} alt="" class="min-w-6 size-6 rounded-sm object-cover" />
	{:else}
		<span
			class="flex size-5 items-center justify-center rounded-sm bg-background-alternative-200 text-[10px] font-semibold text-foreground-default"
		>
			{getNameInitials(name, 1)}
		</span>
	{/if}
{/snippet}

<div
	class="flex max-w-56 items-center overflow-hidden rounded-sm ml-2 text-sm leading-none text-foreground-default"
>
	<a
		href={orgHomeHref}
		class="flex h-8 min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-sm p-1 text-foreground-default"
	>
		{@render orgFace(activeName, activeOrganization?.logo)}
		<span class="min-w-0 truncate font-medium">{activeName}</span>
	</a>
	<button
		bind:this={buttonEl}
		type="button"
		onclick={() => (open = !open)}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label="Switch organization"
		class="flex h-8 shrink-0 cursor-pointer items-center rounded-sm p-1 transition-colors hover:bg-background-overlay-hover"
	>
		<DirectionSvg class="size-5 shrink-0 text-foreground-lighter" />
	</button>
</div>

<Popup {open} anchor={buttonEl} onClose={() => (open = false)} side="bottom" align="start" class="w-56 p-1">
	<div role="menu" aria-label="Organizations">
		{#if loading}
			<div class="flex items-center justify-center py-6 text-foreground-lighter">
				<LoadingSpinnerSvg />
			</div>
		{:else}
			<div class="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
				{#each organizations as organization (organization.id)}
					<button
						type="button"
						role="menuitemradio"
						aria-checked={organization.id === activeOrganization?.id}
						disabled={switchingId !== null}
						onclick={() => switchOrganization(organization.id)}
						class={[
							'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors',
							organization.id === activeOrganization?.id
								? 'bg-background-alternative-200 font-medium text-foreground-default'
								: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default',
						].join(' ')}
					>
						<span class="flex size-5 shrink-0 items-center justify-center">
							{@render orgFace(organization.name, organization.logo)}
						</span>
						<span class="min-w-0 flex-1 truncate">{organization.name}</span>
						{#if switchingId === organization.id}
							<LoadingSpinnerSvg />
						{:else if organization.id === activeOrganization?.id}
							<CheckSvg class="size-4 shrink-0" />
						{/if}
					</button>
				{/each}
			</div>
		{/if}

		<div role="separator" class="-mx-1 my-1 h-px bg-border-overlay"></div>

		<button
			type="button"
			role="menuitem"
			onclick={openCreateModal}
			class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-foreground-light transition-colors hover:bg-background-overlay-hover hover:text-foreground-default"
		>
			<PlusSvg class="size-4 shrink-0" />
			Create organization
		</button>
	</div>
</Popup>
