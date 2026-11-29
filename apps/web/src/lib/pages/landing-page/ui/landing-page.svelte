<script lang="ts">
	import type { Component } from 'svelte';
	import LandingPageBuiltIntoRasputin from './landing-page-built-into-rasputin.svelte';
	import LandingPageConnectAgent from './landing-page-connect-agent.svelte';
	import LandingPageCta from './landing-page-cta.svelte';
	import LandingPageFaq from './landing-page-faq.svelte';
	import LandingPageFooter from './landing-page-footer.svelte';
	import LandingPageHero from './landing-page-hero.svelte';
	import LandingPageMainFeatures from './landing-page-main-features.svelte';
	import LandingPageNavbar from './landing-page-navbar.svelte';

	const framedSections: Component[] = [
		LandingPageMainFeatures,
		LandingPageConnectAgent,
		LandingPageBuiltIntoRasputin,
		LandingPageFaq,
	];
</script>

<LandingPageNavbar />
<LandingPageHero />

<div class="relative">
	<!-- Overlay so rails stay in the column while section rules span the viewport. -->
	<div aria-hidden="true" class="pointer-events-none absolute inset-y-0 z-10 w-full sm:hidden">
		<div class="mx-auto h-full max-w-6xl border-x border-border-default"></div>
	</div>
	{#each framedSections as Section, index (index)}
		<div class="mx-auto max-w-6xl">
			<Section />
		</div>
		<div class="relative z-10 border-b border-border-default"></div>
	{/each}
</div>

<LandingPageCta />
<LandingPageFooter />
