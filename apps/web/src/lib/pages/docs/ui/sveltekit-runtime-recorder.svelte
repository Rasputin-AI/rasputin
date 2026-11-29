<script lang="ts">
	import { RUNTIME_RECORDER_OVERVIEW_SECTIONS, runtimeRecorderOverviewLead } from '../lib';
	import { getDocsPath } from '../lib/docs-platform';
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Runtime recorder
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		{runtimeRecorderOverviewLead}
	</p>
</header>

<section class="mb-12" aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.howItWorks.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.howItWorks.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.howItWorks.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		An <strong class="font-medium text-foreground-default">execution</strong> is one scoped run of
		work. Each HTTP request is one execution; scope other entrypoints with
		<code class="font-mono text-[0.875em]">execution.createScope()</code> the same way. Rasputin
		records function calls, arguments, return values, and exceptions inside that scope.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		When the execution fails, Rasputin attaches that recording to the error. To record healthy runs
		too, open <strong class="font-medium text-foreground-default">Executions</strong>, use
		<strong class="font-medium text-foreground-default">Capture</strong>, and save the next matching
		executions.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		The <code class="font-mono text-[0.875em]">@rasputin-ai/sveltekit/vite</code> plugin instruments
		SSR modules at build time.
	</p>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		The recorder needs a long-running Node process with adapter-node. It is not built for
		adapter-vercel, adapter-netlify, Cloudflare, or other serverless and edge adapters.
	</p>
</section>

<section class="mb-12" aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If you followed Installation, both pieces are already in place:
	</p>
	<div class="flex flex-col gap-4">
		<div class="py-1">
			<p class="mb-1 font-medium">1. Instrument functions</p>
			<p class="m-0 text-sm leading-relaxed text-foreground-light">
				The <code class="font-mono text-[0.875em]">@rasputin-ai/sveltekit/vite</code> plugin
				instruments SSR modules.
			</p>
		</div>
		<div class="pt-1">
			<p class="mb-1 font-medium">2. Scope an execution</p>
			<p class="m-0 text-sm leading-relaxed text-foreground-light">
				<code class="font-mono text-[0.875em]">rasputinServerHooks</code> creates one execution per
				HTTP request. Recorded state stays inside that execution.
			</p>
		</div>
	</div>
</section>

<section aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.whereToGo.label}
	</h2>
	<ol
		class="m-0 max-w-2xl list-decimal space-y-3 pl-5 leading-relaxed text-foreground-light sm:text-sm"
	>
		<li>
			Check <a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath('sveltekit', 'runtimeRecorderCompatibility')}
			>auto-instrumentation support</a> for adapter-node and your Node runtime.
		</li>
		<li>
			Follow <a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath('sveltekit', 'runtimeRecorderSetup')}
			>Instrumentation &amp; executions</a> for non-HTTP work and recorder tuning.
		</li>
	</ol>
</section>