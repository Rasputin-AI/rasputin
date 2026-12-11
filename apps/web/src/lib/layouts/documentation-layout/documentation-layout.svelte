<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { getDocsPlatformFromPath } from '$lib/pages/docs/lib/docs-platform';
	import {
		getDocsSidebarPlatform,
		rememberDocsPlatform,
	} from '$lib/pages/docs/lib/docs-sidebar-platform.svelte';
	import DocsAreaSwitcher from '$lib/pages/docs/ui/docs-area-switcher.svelte';
	import { user } from '$lib/shared/stores';
	import { ThemeSwitcher } from '$lib/shared/theme-switcher';
	import { UserMenuPopup } from '$lib/shared/user-menu-popup';
	import { ROUTES } from '~core/constants';
	import { Menu2Svg, UserSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import DocumentationMobileNavDrawer from './documentation-mobile-nav-drawer.svelte';
	import DocumentationNavbar from './documentation-navbar.svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let popupAnchorElement = $state<HTMLButtonElement>();
	let popupOpen = $state<boolean>(false);
	let mobileNavOpen = $state(false);

	const showSidebar = $derived(getDocsSidebarPlatform(page.url.pathname) !== undefined);

	$effect(() => {
		const platform = getDocsPlatformFromPath(page.url.pathname);
		if (platform) rememberDocsPlatform(platform);
	});
</script>

<div class="documentation-layout fixed inset-0 flex flex-col">
  <header
    data-no-markdown
    class="flex h-12 shrink-0 items-center border-b border-border-default bg-background-surface-100 pr-5 pl-4 sm:pr-4"
  >
    <div class="flex w-full items-center justify-between">
      <div class="flex items-center gap-3 w-full justify-between">
        <div class="flex items-center gap-6">
          <a class="contents" href={ROUTES.web.documentation.root}>
            <img
              draggable="false"
              src="/logos/rasputin-logo-with-text-transparent-bg-v1.png"
              alt="Rasputin"
              class="h-6 w-auto select-none"
            />
          </a>
          <DocsAreaSwitcher />
        </div>

        <div class="items-center gap-2 hidden sm:flex">
          <ThemeSwitcher iconClass="size-3!" />
          {#if showSidebar}
            <Button
              class="p-2!"
              square
              sm
              onclick={() => (mobileNavOpen = !mobileNavOpen)}
            >
              <Menu2Svg class="size-3" />
            </Button>
          {/if}
        </div>
      </div>

      <div class="flex items-center gap-x-4 sm:hidden min-w-fit">
        <ThemeSwitcher iconClass="size-3!" />

        {#if $user}
          <a class="contents" href={ROUTES.web.dashboard.root}>
            <Button primary sm>Dashboard</Button>
          </a>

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
        {:else}
          <div class="flex items-center gap-2 min-w-fit">
            <a class="contents" href={ROUTES.web.auth}>
              <Button sm>Sign in</Button>
            </a>
            <a class="contents" href="{ROUTES.web.auth}?mode=sign-up">
              <Button sm primary>Sign up</Button>
            </a>
          </div>
        {/if}
      </div>
    </div>
  </header>
  <div class="flex min-h-0 w-full flex-1 overflow-hidden">
    {#if showSidebar}
      <DocumentationNavbar class="sm:hidden" />
    {/if}
    <main
      data-documentation-scroll-root
      class="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto"
    >
      {@render children()}
    </main>
  </div>
</div>

<DocumentationMobileNavDrawer
  open={mobileNavOpen}
  onClose={() => (mobileNavOpen = false)}
/>

{#if $user && popupAnchorElement}
  <UserMenuPopup bind:open={popupOpen} anchor={popupAnchorElement} />
{/if}

<style>
  .documentation-layout {
    --tw-prose-size: 1;
    --color-fd-border: var(--color-border-default);
    --color-fd-muted: var(--color-background-alternative);
    --tw-prose-code: var(--color-foreground-default);
  }

  .documentation-layout :global(:not(pre) > code) {
    padding: calc(3px * var(--tw-prose-size));
    font-size: calc(13px * var(--tw-prose-size));
    border: 1px solid;
    border-color: var(--color-fd-border);
    background: var(--color-fd-muted);
    color: var(--tw-prose-code);
    border-radius: 5px;
    font-weight: 400;
  }

  .documentation-layout :global([data-documentation-scroll-root]) {
    scroll-behavior: smooth;
  }

  .documentation-layout :global([data-docs-content] h2),
  .documentation-layout :global([data-docs-content] h3) {
    scroll-margin-top: 4rem;
  }
</style>
