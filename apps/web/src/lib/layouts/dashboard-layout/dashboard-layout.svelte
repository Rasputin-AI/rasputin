<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { handleOrganizationIntegrationCallback } from '$lib/shared/org-integrations';
	import { RASPUTIN_CLOUD_ORIGIN } from '$lib/shared/site/rasputin-site';
	import { organizationUsage, orgIntegrations, projectSummaries, user } from '$lib/shared/stores';
	import { UserMenuPopup } from '$lib/shared/user-menu-popup';
	import { ROUTES } from '~core/constants';
	import { BookSvg, UserSvg } from '~ui/lib/assets';
	import { Button, DashboardNavbar, Tooltip } from '~ui/lib/components';
	import EnvironmentSwitcher from './environment-switcher.svelte';
	import { dashboardNavItems } from './lib/dashboard-nav-items';
	import OrgSwitcher from './org-switcher.svelte';
	import ProjectSwitcher from './project-switcher.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let popupAnchorElement = $state<HTMLButtonElement>();
	let popupOpen = $state<boolean>(false);

	const organizationId = $derived(page.params.organizationId ?? $user?.organization?.id);
	const projectId = $derived(page.params.projectId);
	const navbarItems = $derived(dashboardNavItems(organizationId, projectId));
	const docsHref = $derived(
		page.data.deploymentMode === 'self-hosted'
			? `${RASPUTIN_CLOUD_ORIGIN}${ROUTES.web.documentation.root}`
			: ROUTES.web.documentation.root,
	);

	const activeProject = $derived(
		$projectSummaries.projects.find((project) => project.id === projectId),
	);

	onMount(async () => {
		const callback = handleOrganizationIntegrationCallback(new URL(page.url));

		if (callback) {
			void goto(callback.cleanUrl, {
				replaceState: true,
				keepFocus: true,
				noScroll: true,
			});

			if (callback.connected) {
				orgIntegrations.resetDetails();
			}
		}

		await Promise.all([
			orgIntegrations.loadSummary(),
			projectSummaries.load(),
			organizationUsage.load(),
		]);
	});
</script>

<div class="flex h-screen w-screen flex-col">
  <header
    class="flex h-12 shrink-0 items-center border-b border-border-default bg-background-surface-100 pr-4 pl-3.5"
  >
    <div class="flex items-center justify-between w-full">
      <div class="flex min-w-0 items-center gap-3">
        <a href={ROUTES.web.root} class="flex shrink-0">
          <img
            draggable="false"
            src="/logos/rasputin-logo-transparent-bg-v1.png"
            alt="Rasputin"
            class="h-6 w-6 select-none"
          />
        </a>
        <OrgSwitcher />
        {#if projectId && activeProject}
          <span class="text-foreground-muted text-sm" aria-hidden="true">/</span>
          <ProjectSwitcher {projectId} {activeProject} />
          <span class="text-foreground-muted text-sm" aria-hidden="true">/</span>
          <EnvironmentSwitcher />
        {/if}
      </div>

      <div class="flex items-center gap-x-2">
        <Tooltip content="Documentation">
          <a class="contents" href={docsHref} target="_blank" rel="noopener noreferrer">
            <Button circle >
              <BookSvg />
            </Button>
          </a>
        </Tooltip>
        <button
          type="button"
          bind:this={popupAnchorElement}
          onclick={() => (popupOpen = !popupOpen)}
          aria-expanded={popupOpen}
          class="{$user?.image
            ? 'border border-foreground-default/70'
            : 'bg-foreground-default p-2 text-foreground-contrast'} ml-auto flex cursor-pointer items-center justify-center rounded-full"
        >
          {#if $user?.image}
            <img src={$user.image} alt="User" class="h-8 w-8 rounded-full" />
          {:else}
            <UserSvg />
          {/if}
        </button>
      </div>
    </div>
  </header>
  <div class="flex min-h-0 w-full flex-1 overflow-hidden">
    <DashboardNavbar
      currentPath={page.url.pathname}
      items={navbarItems}
    />
    <main class="flex min-h-0 min-w-0 flex-1 flex-col">
      {@render children()}
    </main>
  </div>
</div>

<UserMenuPopup bind:open={popupOpen} anchor={popupAnchorElement} />
