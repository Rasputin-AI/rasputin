<script lang="ts">
	import { page } from '$app/state';
	import { SECURITY_OVERVIEW_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath } from '../lib/docs-platform';
	import { securityOverviewCards } from '../lib/security-content';

	const platform = $derived(getDocsLinkPlatform(page.url.pathname));
</script>

<header class="mb-12">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Security
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Rasputin receives production errors and, if you enable it, runtime context. That data is
		encrypted on the way to us, isolated to your organization, and used only to run the product.
	</p>
	<p class="mt-4 max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		We do not train on your data. The third-party LLM providers we call keep nothing after the
		request and do not train on it either.
	</p>
</header>

<section aria-labelledby={SECURITY_OVERVIEW_SECTIONS.inThisSection.id}>
	<h2
		id={SECURITY_OVERVIEW_SECTIONS.inThisSection.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{SECURITY_OVERVIEW_SECTIONS.inThisSection.label}
	</h2>
	<div class="mt-4 flex flex-col gap-4">
		{#each securityOverviewCards as card (card.role)}
			<a
				href={getDocsPath(platform, card.role)}
				class="rounded-md border border-border-default px-4 py-4 transition-colors hover:border-border-strong"
			>
				<p class="mb-1 font-medium">{card.title}</p>
				<p class="m-0 text-sm leading-relaxed text-foreground-light">{card.description}</p>
			</a>
		{/each}
	</div>
</section>
