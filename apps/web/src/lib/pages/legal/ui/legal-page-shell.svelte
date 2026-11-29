<script lang="ts">
	import type { Snippet } from 'svelte';
	import { LANDING_PAGE_NAVBAR_HEIGHT } from '$lib/pages/landing-page/lib';
	import { LandingPageFooter, LandingPageNavbar } from '$lib/pages/landing-page/ui';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<div class="fixed inset-0 flex flex-col">
	<LandingPageNavbar />

	<main
		data-legal-scroll-root
		style="margin-top: {LANDING_PAGE_NAVBAR_HEIGHT}px"
		class="min-h-0 flex-1 overflow-y-auto scroll-smooth"
	>
		<div class="flex min-h-full flex-col">
			<div class="flex-1">
				{@render children()}
			</div>
			<LandingPageFooter class="border-t border-border-default" />
		</div>
	</main>
</div>
