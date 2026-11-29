<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_COMPATIBILITY_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';
	import { deriveRuntimeSupportRows, recorderSupportNote } from '../lib/runtime-recorder-content';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const serverPlatform = $derived(getDocsServerPlatform(page.url.pathname));
	const supportRows = $derived(deriveRuntimeSupportRows(serverPlatform));
</script>


<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Auto-instrumentation support
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Auto-instrumentation wraps functions at build or startup. Check this before you change scripts. If
		your setup is not listed, use
		<code class="font-mono text-[0.875em]">execution.trace()</code> and
		<code class="font-mono text-[0.875em]">execution.createScope()</code> as described in
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath(linkPlatform, 'runtimeRecorderSetup')}
		>Instrumentation &amp; executions</a>.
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
				{#each supportRows as row (row.environment)}
					<tr class="border-t border-border-default">
						<td class="px-4 py-3">{row.environment}</td>
						<td class="px-4 py-3 text-foreground-light">{row.support}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="mt-3 max-w-2xl text-sm leading-relaxed text-foreground-light">
		{recorderSupportNote[serverPlatform]}
	</p>
	<p class="mt-6 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Next:
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath(linkPlatform, 'runtimeRecorderSetup')}
		>
			Continue to instrumentation &amp; executions
		</a>
	</p>
</section>
