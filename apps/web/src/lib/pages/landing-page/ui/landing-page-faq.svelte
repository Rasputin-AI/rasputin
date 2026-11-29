<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { LANDING_PAGE_FAQ_ITEMS } from '../lib/landing-page-faq';
	import LandingPageFaqItem from './landing-page-faq-item.svelte';
</script>

<section class="py-section md:py-16">
	<div
		class="grid grid-cols-[minmax(0,4fr)_minmax(0,7fr)] gap-16 px-8 lg:grid-cols-1 lg:gap-8 sm:px-5"
	>
		<div>
			<h2 class="text-[36px] leading-[1.15] tracking-[-0.03em] lg:text-[28px] sm:text-2xl">
				Questions
			</h2>
			<p class="mt-4 text-base leading-relaxed text-foreground-light">
				Setup guides and configuration are in the
				<a href={ROUTES.web.documentation.root} class="font-medium hover:underline">documentation</a>.
			</p>
		</div>

		<div class="select-none divide-y divide-border-default border-y border-border-default">
			{#each LANDING_PAGE_FAQ_ITEMS as item (item.question)}
				<LandingPageFaqItem question={item.question} answer={item.answer} link={item.link} />
			{/each}
		</div>
	</div>
</section>
