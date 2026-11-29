<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_OVERVIEW_SECTIONS, runtimeRecorderOverviewLead } from '../lib';
	import { getDocsLinkPlatform, getDocsPath } from '../lib/docs-platform';
	import RuntimeRecorderOverviewSteps from './runtime-recorder-overview-steps.svelte';

	const platform = $derived(getDocsLinkPlatform(page.url.pathname));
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
		work in your app. Open it with
		<code class="font-mono text-[0.875em]">execution.createScope()</code> for an HTTP handler, a queue
		worker, a cron task, or any other entrypoint you define. Inside that scope, Rasputin records
		function calls, arguments, return values, and exceptions.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		When the execution fails, Rasputin attaches that recording to the error. To record healthy runs
		too, open <strong class="font-medium text-foreground-default">Executions</strong>, use
		<strong class="font-medium text-foreground-default">Capture</strong>, and save the next matching
		executions.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Rasputin must <strong class="font-medium text-foreground-default">instrument</strong> your functions
		to see those calls. Usually that means
		<strong class="font-medium text-foreground-default">auto-instrumentation</strong>: run
		<code class="font-mono text-[0.875em]">rasputin-instrument</code> on compiled output, or use
		<code class="font-mono text-[0.875em]">bun --preload …</code> /
		<code class="font-mono text-[0.875em]">node --import …</code> when you run TypeScript directly.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Rasputin records while your process is running. Use it on a long-running Node or Bun server. It
		is not built for serverless platforms that freeze or exit after each request.
	</p>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		See <a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath(platform, 'runtimeRecorderCompatibility')}
		>auto-instrumentation support</a> before you change build or start scripts. If auto-instrumentation
		is not an option, see <a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath(platform, 'runtimeRecorderSetup')}
		>Instrumentation &amp; executions</a> for manual instrumentation and scoping.
	</p>
</section>

<RuntimeRecorderOverviewSteps />