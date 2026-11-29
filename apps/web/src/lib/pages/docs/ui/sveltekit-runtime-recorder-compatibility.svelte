<script lang="ts">
	import { RUNTIME_RECORDER_COMPATIBILITY_SECTIONS } from '../lib';
	import { getDocsPath } from '../lib/docs-platform';
	import {
		sveltekitRecorderSupportNote,
		sveltekitRuntimeSupportRows,
	} from '../lib/sveltekit-runtime-recorder-content';
</script>


<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Auto-instrumentation support
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Auto-instrumentation is the <code class="font-mono text-[0.875em]">@rasputin-ai/sveltekit/vite</code>
		plugin. Check the table before you change adapter or deploy target.
	</p>
</header>

<section aria-labelledby={RUNTIME_RECORDER_COMPATIBILITY_SECTIONS.runtimeSupport.id}>
	<h2
		id={RUNTIME_RECORDER_COMPATIBILITY_SECTIONS.runtimeSupport.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_COMPATIBILITY_SECTIONS.runtimeSupport.label}
	</h2>
	<div class="overflow-x-auto rounded-md border border-border-default">
		<table class="w-full min-w-152 border-collapse text-left text-sm">
			<thead class="bg-background-alternative text-foreground-light">
				<tr>
					<th class="px-4 py-3 font-medium">Environment</th>
					<th class="px-4 py-3 font-medium">Auto-instrumentation</th>
				</tr>
			</thead>
			<tbody>
				{#each sveltekitRuntimeSupportRows as row (row.environment)}
					<tr class="border-t border-border-default">
						<td class="px-4 py-3">{row.environment}</td>
						<td class="px-4 py-3 text-foreground-light">{row.support}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="mt-3 max-w-2xl text-sm leading-relaxed text-foreground-light">
		{sveltekitRecorderSupportNote}
	</p>
	<p class="mt-6 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Next:
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'runtimeRecorderSetup')}
		>
			Continue to instrumentation &amp; executions
		</a>
	</p>
</section>
