<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsServerPlatform } from '../lib/docs-platform';
	import { deriveExecutionTraceExample } from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const traceExample = $derived(deriveExecutionTraceExample(platform));
</script>

<section aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.manualInstrumentation.id}>
	<h2
		id={RUNTIME_RECORDER_SETUP_SECTIONS.manualInstrumentation.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_SETUP_SECTIONS.manualInstrumentation.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If auto-instrumentation is not an option (for example, a single-file bundle), wrap functions with
		<code class="font-mono text-[0.875em]">execution.trace()</code> inside an execution scope.
	</p>
	<DocsCodeBlock code={traceExample} language="typescript" copyLabel="Copy execution.trace example" />
</section>
