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
		An <strong class="font-medium text-foreground-default">execution</strong> is one run of work: an
		HTTP request, a background job, a scheduled run, or any custom work you define. Rasputin records which functions ran inside it, how they nest, and how long
		they took (sampled by default). Once an error has appeared, matching executions also keep arguments and return values.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		When an execution fails, its recording is attached to the error. To record healthy ones, open
		<strong class="font-medium text-foreground-default">Executions</strong> in your dashboard and
		choose <strong class="font-medium text-foreground-default">Capture</strong>.
	</p>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Production needs adapter-node.
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'compatibility')}>Check compatibility</a
		>.
	</p>
</section>

<section aria-labelledby={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}>
	<h2
		id={RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_OVERVIEW_SECTIONS.twoSteps.label}
	</h2>
	<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If you followed
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'installation')}>Installation</a
		>, you're done. The Vite plugin instruments your server code, and
		<code class="font-mono text-[0.875em]">rasputinServerHooks</code> scopes each request. You can
		also
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'runtimeRecorderExecutions')}>scope jobs, cron runs, and custom work</a
		>, or
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'runtimeRecorderConfiguration')}>tune the recorder</a
		>.
	</p>
</section>
