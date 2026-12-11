<script lang="ts">
	import { page } from '$app/state';
	import { CONFIGURATION_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveRecorderConfigExample,
		recorderConfigOptions,
	} from '../lib/runtime-recorder-content';
	import { sveltekitRecorderConfigExample } from '../lib/sveltekit-runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';
	import RuntimeRecorderAdaptiveModeSection from './runtime-recorder-adaptive-mode-section.svelte';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));

	const getConfigExample = () => {
		if (linkPlatform === 'sveltekit') return sveltekitRecorderConfigExample;

		return deriveRecorderConfigExample(getDocsServerPlatform(page.url.pathname));
	};

	const configExample = $derived(getConfigExample());
</script>

<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Configuration
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		The recorder works out of the box. Change these only if you need to.
	</p>
</header>

<div class="space-y-12">
	<RuntimeRecorderAdaptiveModeSection />

	<section aria-labelledby={CONFIGURATION_SECTIONS.recorderOptions.id}>
		<h2
			id={CONFIGURATION_SECTIONS.recorderOptions.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{CONFIGURATION_SECTIONS.recorderOptions.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Set these under <code class="font-mono text-[0.875em]">executionRecorder</code>. Each error
			snapshot is capped at 256 KiB.
		</p>
		<div class="overflow-x-auto rounded-md border border-border-default">
			<table class="w-full min-w-152 border-collapse text-left text-sm">
				<thead class="bg-background-alternative text-foreground-light">
					<tr>
						<th class="px-4 py-3 font-medium">Field</th>
						<th class="w-min px-4 py-3 font-medium whitespace-nowrap">Default</th>
						<th class="px-4 py-3 font-medium">What it does</th>
					</tr>
				</thead>
				<tbody>
					{#each recorderConfigOptions as option (option.name)}
						<tr class="border-t border-border-default">
							<td class="px-4 py-3 text-xs"><code class="font-mono">{option.name}</code></td>
							<td class="w-min px-4 py-3 text-xs whitespace-nowrap">
								<code class="font-mono">{option.defaultValue}</code>
							</td>
							<td class="px-4 py-3 text-foreground-light">{option.description}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="mt-4">
			<DocsCodeBlock
				code={configExample}
				language="typescript"
				copyLabel="Copy recorder configuration"
			/>
		</div>
	</section>

	<section aria-labelledby={CONFIGURATION_SECTIONS.sensitiveData.id}>
		<h2
			id={CONFIGURATION_SECTIONS.sensitiveData.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{CONFIGURATION_SECTIONS.sensitiveData.label}
		</h2>
		<p class="max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			Recordings can include arguments and return values. Rasputin redacts common secret names, plus
			anything in <code class="font-mono text-[0.875em]">redactKeys</code>, by property name. See
			<a
				class="font-medium text-brand-link hover:underline"
				href={getDocsPath(linkPlatform, 'securityRedaction')}>Redaction</a
			> for what's hidden and how to skip files.
		</p>
	</section>
</div>
