<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveCaptureWithObservationExample,
		deriveCreateScopeExample,
		deriveScheduledScopeExample,
		executionKindRows,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import RuntimeRecorderHttpSection from './runtime-recorder-http-section.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const jobExample = $derived(deriveCreateScopeExample(platform));
	const scheduledExample = $derived(deriveScheduledScopeExample(platform));
	const observationExample = $derived(deriveCaptureWithObservationExample(platform));
</script>

<section class="space-y-10" aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.executions.id}>
	<div>
		<h2
			id={RUNTIME_RECORDER_SETUP_SECTIONS.executions.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.executions.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			An <strong class="font-medium text-foreground-default">execution</strong> groups instrumented
			calls for one scoped run of work. Recorder state lives only inside that scope and is attached
			when the work fails.
		</p>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full min-w-152 border-collapse text-left text-sm">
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
	</div>

	<RuntimeRecorderHttpSection />

	<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.id}>
		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.backgroundJobs.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Wrap each queue message, worker loop, or cron run. Use
			<code class="font-mono text-[0.875em]">kind: 'job'</code> or
			<code class="font-mono text-[0.875em]">kind: 'scheduled'</code> and a stable
			<code class="font-mono text-[0.875em]">name</code>. Call
			<code class="font-mono text-[0.875em]">scope.captureInput()</code> with the payload so a
			failure still has input in light adaptive mode.
		</p>
		<DocsCodeBlock code={jobExample} language="typescript" copyLabel="Copy job scope example" />
		<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			For cron-style work, use <code class="font-mono text-[0.875em]">kind: 'scheduled'</code>:
		</p>
		<DocsCodeBlock
			code={scheduledExample}
			language="typescript"
			copyLabel="Copy scheduled scope example"
		/>
	</div>

	<div aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.id}>
		<h3
			id={RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.id}
			class="mb-2 text-base font-medium"
		>
			{RUNTIME_RECORDER_SETUP_SECTIONS.executionLifecycle.label}
		</h3>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			<code class="font-mono text-[0.875em]">scope.run()</code> only enters the async context. You still
			own <code class="font-mono text-[0.875em]">await</code>. When you catch an error, call
			<code class="font-mono text-[0.875em]">observeError</code> and pass
			<code class="font-mono text-[0.875em]">observation</code> to
			<code class="font-mono text-[0.875em]">captureException</code>.
		</p>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Call <code class="font-mono text-[0.875em]">finish()</code> when the work ends. For HTTP, pass
			<code class="font-mono text-[0.875em]">request.status</code> when you have it. For streams, call
			<code class="font-mono text-[0.875em]">finish()</code> when the stream closes.
		</p>
		<DocsCodeBlock
			code={observationExample}
			language="typescript"
			copyLabel="Copy captureException with observation"
		/>
	</div>
</section>
