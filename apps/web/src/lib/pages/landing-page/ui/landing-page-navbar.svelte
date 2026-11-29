<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { user } from '$lib/shared/stores';
	import { UserMenuPopup } from '$lib/shared/user-menu-popup';
	import { ROUTES } from '~core/constants';
	import { Menu2Svg, UserSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { LANDING_PAGE_NAVBAR_HEIGHT } from '../lib';
	import { LANDING_GET_STARTED_HREF, LANDING_PAGE_NAV_LINKS } from '../lib/landing-page-nav-links';
	import LandingPageMobileNav from './landing-page-mobile-nav.svelte';

	let popupAnchorElement = $state<HTMLButtonElement>();
	let popupOpen = $state(false);
	let mobileNavOpen = $state(false);

	const isMobile = new MediaQuery('(width < 40rem)');

	$effect(() => {
		if (!isMobile.current) mobileNavOpen = false;
	});
</script>

<nav
	style="height: {LANDING_PAGE_NAVBAR_HEIGHT}px"
	class="fixed top-0 right-0 left-0 z-50 w-full border-b border-border-default bg-background-default"
>
	<div class="mx-auto flex h-full max-w-6xl items-center justify-between px-16 sm:px-5">
		<a href={ROUTES.web.root}>
			<img
				draggable="false"
				src="/logos/rasputin-logo-transparent-bg-v1.png"
				alt="Rasputin"
				class="h-8 w-8 select-none hover:rotate-[-7deg]"
			/>
		</a>

		<div class="flex items-center gap-5 sm:hidden">
			{#each LANDING_PAGE_NAV_LINKS as link (link.href)}
				<a
					href={link.href}
					class="text-sm text-foreground-light transition-colors hover:text-foreground-default"
				>
					{link.label}
				</a>
			{/each}
		</div>

		<div class="flex items-center gap-5 sm:gap-2">
			{#if $user}
				<span class="sm:hidden">
					<a class="contents" href={ROUTES.web.dashboard.root}>
						<Button primary sm>Dashboard</Button>
					</a>
				</span>

				<button
					type="button"
					bind:this={popupAnchorElement}
					onclick={() => {
						mobileNavOpen = false;
						popupOpen = !popupOpen;
					}}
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

				<UserMenuPopup bind:open={popupOpen} anchor={popupAnchorElement} />
			{:else}
				<div class="flex items-center gap-2 sm:hidden">
					<a class="contents" href={ROUTES.web.auth}>
						<Button sm>Sign in</Button>
					</a>
					<a class="contents" href={LANDING_GET_STARTED_HREF}>
						<Button sm primary>Get started</Button>
					</a>
				</div>
			{/if}

			<div class="hidden sm:flex">
				<Button
					class="p-2!"
					square
					sm
					aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
					aria-expanded={mobileNavOpen}
					aria-controls="landing-page-mobile-nav"
					onclick={() => {
						popupOpen = false;
						mobileNavOpen = !mobileNavOpen;
					}}
				>
					<Menu2Svg class="size-3" />
				</Button>
			</div>
		</div>
	</div>
</nav>

<LandingPageMobileNav open={mobileNavOpen} onClose={() => (mobileNavOpen = false)} />
