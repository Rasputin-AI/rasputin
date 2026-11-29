<script lang="ts">
	import { page } from '$app/state';
	import { user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import { Button } from '~ui/lib/components';
	import { LANDING_PAGE_NAVBAR_HEIGHT } from '../lib';
	import { LANDING_GET_STARTED_HREF, LANDING_PAGE_NAV_LINKS } from '../lib/landing-page-nav-links';

	let { open, onClose }: { open: boolean; onClose: () => void } = $props();

	const pathname = $derived(page.url.pathname);

	$effect(() => {
		if (!open) return;
		document.body.style.overflow = 'hidden';
		return () => {
			document.body.style.removeProperty('overflow');
		};
	});
</script>

<svelte:window
	onkeydown={(event) => {
		if (open && event.key === 'Escape') onClose();
	}}
/>

{#if open}
	<div
		id="landing-page-mobile-nav"
		class="fixed inset-x-0 bottom-0 z-51 flex flex-col bg-background-default outline-none"
		style="top: {LANDING_PAGE_NAVBAR_HEIGHT}px"
		role="dialog"
		aria-modal="true"
		aria-label="Navigation"
		tabindex="-1"
		{@attach (element) => {
			element.focus({ preventScroll: true });
		}}
	>
		<nav class="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-4">
			{#each LANDING_PAGE_NAV_LINKS as link (link.href)}
				{@const active =
					pathname === link.href || pathname.startsWith(`${link.href}/`)}
				<a
					href={link.href}
					onclick={onClose}
					aria-current={active ? 'page' : undefined}
					class={[
						'block py-3 text-sm transition-colors',
						active
							? 'font-medium text-foreground-default'
							: 'text-foreground-light hover:text-foreground-default',
					]}
				>
					{link.label}
				</a>
			{/each}
		</nav>

		<div class="shrink-0 border-t border-border-default px-5 py-4">
			{#if $user}
				<a class="contents" href={ROUTES.web.dashboard.root} onclick={onClose}>
					<Button primary class="w-full">Dashboard</Button>
				</a>
			{:else}
				<div class="flex gap-2">
					<a class="contents" href={ROUTES.web.auth} onclick={onClose}>
						<Button class="w-full">Sign in</Button>
					</a>
					<a class="contents" href={LANDING_GET_STARTED_HREF} onclick={onClose}>
						<Button primary class="w-full">Get started</Button>
					</a>
				</div>
			{/if}
		</div>
	</div>
{/if}
