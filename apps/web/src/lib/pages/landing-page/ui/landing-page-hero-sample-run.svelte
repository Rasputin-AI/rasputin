<script lang="ts">
	import { createLandingPageHeroSampleRun } from '../lib/landing-page-hero-sample-run.svelte';
	import LandingPageHeroDetailCard from './landing-page-hero-detail-card.svelte';
	import LandingPageHeroFunctionStage from './landing-page-hero-function-stage.svelte';
	import LandingPageHeroGridPulse from './landing-page-hero-grid-pulse.svelte';
	import LandingPageHeroRunSwitcher from './landing-page-hero-run-switcher.svelte';

	interface Props {
		copy: HTMLElement | undefined;
		glow?: boolean;
	}

	let { copy, glow = $bindable(false) }: Props = $props();

	const hero = createLandingPageHeroSampleRun(() => copy, { set: (value) => (glow = value) });
</script>

<svelte:window onpointerdown={hero.dismiss} onkeydown={hero.dismiss} />

<canvas
	bind:this={hero.canvas}
	class="pointer-events-none invisible absolute inset-0 -z-10 block size-full"
	aria-hidden="true"
></canvas>

{#if hero.waving}
	<LandingPageHeroGridPulse frame={hero.frame} />
{/if}

{#if !hero.phone}
	<LandingPageHeroRunSwitcher
		run={hero.run}
		delay="{hero.switcherDelay}ms"
		shown={hero.shown}
		onselect={hero.switchRun}
	/>

	<LandingPageHeroFunctionStage
		bind:stage={hero.stage}
		run={hero.run}
		nodes={hero.nodes}
		delays={hero.delays}
		selected={hero.selected}
		cardOpen={hero.cardOpen}
		cardAt={hero.cardAt}
		linked={hero.linked}
		flash={hero.flash}
		quiet={hero.quiet}
		shown={hero.shown}
		waving={hero.waving}
		gliding={hero.gliding}
		invite={hero.invite}
		onselect={hero.selectFunction}
		oninspect={hero.inspectFunction}
		onrelease={hero.releaseFunction}
	/>

	<LandingPageHeroDetailCard
		shown={hero.shown}
		cardOpen={hero.cardOpen}
		waving={hero.waving}
		run={hero.run}
		selected={hero.selected}
		cardAt={hero.cardAt}
		delay={hero.cardDelay}
	/>
{/if}