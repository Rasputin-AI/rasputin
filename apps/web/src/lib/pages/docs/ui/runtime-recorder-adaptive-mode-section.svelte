<script lang="ts">
	import { page } from '$app/state';
	import { CONFIGURATION_SECTIONS } from '../lib';
	import { getDocsPlatformFromPath, getDocsServerPlatform } from '../lib/docs-platform';
	import { deriveAdaptiveModeConfigExample } from '../lib/runtime-recorder-content';
	import { sveltekitAdaptiveModeConfigExample } from '../lib/sveltekit-runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const getConfigExample = () => {
		if (getDocsPlatformFromPath(page.url.pathname) === 'sveltekit') {
			return sveltekitAdaptiveModeConfigExample;
		}

		return deriveAdaptiveModeConfigExample(getDocsServerPlatform(page.url.pathname));
	};

	const configExample = $derived(getConfigExample());
</script>

<section aria-labelledby={CONFIGURATION_SECTIONS.adaptiveMode.id}>
	<h2
		id={CONFIGURATION_SECTIONS.adaptiveMode.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{CONFIGURATION_SECTIONS.adaptiveMode.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		To keep overhead low, Rasputin records which functions ran and how they nest, but not their
		values. It also times only a sample of calls, unless you set
		<code class="font-mono text-[0.875em]">dynamicDurationSampling: false</code>.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		When an error appears, matching executions (the same route, job name, and so on) capture arguments and return
		values for the next hour. The run that failed first doesn't have them. HTTP
		<code class="font-mono text-[0.875em]">4xx</code> responses don't count.
	</p>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Need values from the very first failure? Capture them every time, at the cost of more CPU and
		memory:
	</p>
	<DocsCodeBlock
		code={configExample}
		language="typescript"
		copyLabel="Copy alwaysCaptureValues configuration"
	/>
</section>
