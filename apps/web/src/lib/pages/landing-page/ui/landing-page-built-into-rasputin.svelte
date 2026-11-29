<script lang="ts">
	import type { Component } from 'svelte';
	import { FilterSvg, PlugConnectedSvg, Stack2Svg, VolumeOffSvg } from '~ui/lib/assets';
	import { LANDING_PAGE_BUILT_IN_FEATURES } from '../lib/landing-page-built-in-features';
	import LandingPageSectionHeader from './landing-page-section-header.svelte';

	const icons: Record<
		(typeof LANDING_PAGE_BUILT_IN_FEATURES)[number]['id'],
		Component<{ class?: string }>
	> = {
		grouping: Stack2Svg,
		noise: VolumeOffSvg,
		integrations: PlugConnectedSvg,
		recording: FilterSvg,
	};
</script>

<section>
	<div class="border-b border-border-default py-8">
		<LandingPageSectionHeader eyebrow="Other features" title="Built into Rasputin" />
	</div>

	<div class="grid grid-cols-4 gap-px bg-border-default lg:grid-cols-2 md:grid-cols-1">
		{#each LANDING_PAGE_BUILT_IN_FEATURES as feature (feature.id)}
			{@const Icon = icons[feature.id]}
			<article class="bg-background-default px-8 py-8 sm:px-5">
				<Icon class="mb-5 size-5 text-foreground-light" />
				<h3 class="text-lg leading-snug tracking-[-0.02em]">{feature.title}</h3>
				<p class="mt-2 text-sm leading-relaxed text-pretty text-foreground-light">
					{feature.description}
				</p>
			</article>
		{/each}
	</div>
</section>
