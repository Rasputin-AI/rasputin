<script lang="ts">
	import { page } from '$app/state';
	import { EXECUTIONS_SECTIONS } from '../lib';
	import { getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveCaptureWithObservationExample,
		deriveCreateScopeExample,
		deriveExecutionTraceExample,
		deriveScheduledScopeExample,
		executionKindRows,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import RuntimeRecorderHttpSection from './runtime-recorder-http-section.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const jobExample = $derived(deriveCreateScopeExample(platform));
	const scheduledExample = $derived(deriveScheduledScopeExample(platform));
	const observationExample = $derived(deriveCaptureWithObservationExample(platform));
	const traceExample = $derived(deriveExecutionTraceExample(platform));
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Executions
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		An execution is one run of work: an HTTP request, a background job, a scheduled run, or any
		custom work you define. Open a scope around it, and Rasputin records what happens inside.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={EXECUTIONS_SECTIONS.kinds.id}>
		<h2
			id={EXECUTIONS_SECTIONS.kinds.id}
			class="mb-4 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.kinds.label}
		</h2>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full border-collapse text-left text-sm">
				<thead class="bg-background-alternative text-foreground-light">
					<tr>
						<th class="px-4 py-3 font-medium">kind</th>
						<th class="px-4 py-3 font-medium">Use for</th>
					</tr>
				</thead>
				<tbody>
					{#each executionKindRows as row (row.kind)}
						<tr class="border-t border-border-default">
							<td class="px-4 py-3 text-xs"><code class="font-mono">{row.kind}</code></td>
							<td class="px-4 py-3 text-foreground-light">{row.description}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<RuntimeRecorderHttpSection />

	<section aria-labelledby={EXECUTIONS_SECTIONS.backgroundJobs.id}>
		<h2
			id={EXECUTIONS_SECTIONS.backgroundJobs.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.backgroundJobs.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Wrap each queue message or worker run, and give it a stable
			<code class="font-mono text-[0.875em]">name</code>. Pass the payload to
			<code class="font-mono text-[0.875em]">captureInput()</code>, so a failure keeps its input.
		</p>
		<DocsCodeBlock code={jobExample} language="typescript" copyLabel="Copy job scope example" />
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			For cron runs, use <code class="font-mono text-[0.875em]">kind: 'scheduled'</code>:
		</p>
		<DocsCodeBlock
			code={scheduledExample}
			language="typescript"
			copyLabel="Copy scheduled scope example"
		/>
	</section>

	<section aria-labelledby={EXECUTIONS_SECTIONS.executionLifecycle.id}>
		<h2
			id={EXECUTIONS_SECTIONS.executionLifecycle.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.executionLifecycle.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">scope.run()</code> doesn't await for you. When you catch
			an error, pass the result of
			<code class="font-mono text-[0.875em]">observeError()</code> to
			<code class="font-mono text-[0.875em]">captureException()</code>, so the recording is attached
			to it.
		</p>
		<DocsCodeBlock
			code={observationExample}
			language="typescript"
			copyLabel="Copy captureException with observation"
		/>
		<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Call <code class="font-mono text-[0.875em]">finish()</code> when the work ends. For HTTP, pass
			the response status. For streams, call it when the stream closes.
		</p>
	</section>

	<section aria-labelledby={EXECUTIONS_SECTIONS.manualInstrumentation.id}>
		<h2
			id={EXECUTIONS_SECTIONS.manualInstrumentation.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{EXECUTIONS_SECTIONS.manualInstrumentation.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Can't instrument your build? Wrap the functions you care about with
			<code class="font-mono text-[0.875em]">execution.trace()</code>, and call them inside a scope.
		</p>
		<DocsCodeBlock
			code={traceExample}
			language="typescript"
			copyLabel="Copy execution.trace example"
		/>
	</section>
</div>
