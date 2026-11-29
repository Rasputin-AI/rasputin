<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsPlatformFromPath, getDocsServerPlatform } from '../lib/docs-platform';
	import { deriveAdaptiveModeConfigExample } from '../lib/runtime-recorder-content';
	import { sveltekitAdaptiveModeConfigExample } from '../lib/sveltekit-runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const docsPlatform = $derived(getDocsPlatformFromPath(page.url.pathname));
	const configExample = $derived(
		docsPlatform === 'sveltekit'
			? sveltekitAdaptiveModeConfigExample
			: deriveAdaptiveModeConfigExample(getDocsServerPlatform(page.url.pathname)),
	);
</script>

<section aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.adaptiveMode.id}>
	<h2
		id={RUNTIME_RECORDER_SETUP_SECTIONS.adaptiveMode.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_SETUP_SECTIONS.adaptiveMode.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Adaptive recording is the default. It skips value capture on the happy path and still records
		call history and timings, so you keep useful failures with less overhead. Capturing every
		argument and return on every call adds CPU and memory work on busy servers.
	</p>
	<p class="mb-2 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">By default:</p>
	<ol
		class="m-0 mb-4 max-w-2xl list-decimal space-y-3 pl-5 leading-relaxed text-foreground-light sm:text-sm"
	>
		<li>Each execution still records which functions ran, how they nest, and how long they took.</li>
		<li>
			Arguments and returns wait until a qualifying error (a failure Rasputin reports). HTTP
			<code class="font-mono text-[0.875em]">4xx</code> responses do not turn on full capture.
		</li>
		<li>
			That error turns on full capture for the same execution type (same job name, route, and so on)
			for <code class="font-mono text-[0.875em]">dynamicFullCaptureDurationMs</code>, default 1 hour.
			See <a class="font-medium text-brand-link hover:underline" href="#recorder-configuration"
				>Configuration</a
			> for the window and optional duration sampling.
		</li>
		<li>
			Matching runs that start during the window include argument and return values. The run that
			failed does not.
		</li>
	</ol>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Need values on every execution, including the first failure? Set
		<code class="font-mono text-[0.875em]">alwaysCaptureValues: true</code>.
	</p>
	<DocsCodeBlock
		code={configExample}
		language="typescript"
		copyLabel="Copy alwaysCaptureValues configuration"
	/>
</section>
