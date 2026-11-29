<script lang="ts">
	import { page } from '$app/state';
	import { RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsServerPlatform } from '../lib/docs-platform';
	import {
		deriveRecorderConfigExample,
		recorderConfigOptions,
	} from '../lib/runtime-recorder-content';
	import DocsCodeBlock from './docs-code-block.svelte';

	const platform = $derived(getDocsServerPlatform(page.url.pathname));
	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const configExample = $derived(deriveRecorderConfigExample(platform));
</script>

<section aria-labelledby={RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.id}>
	<h2
		id={RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Recording is on by default. Change these to exclude noisy code, redact fields, or use less memory.
		Each error snapshot is capped at 256 KiB.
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
		<DocsCodeBlock code={configExample} language="typescript" copyLabel="Copy recorder configuration" />
	</div>
	<div
		class="mt-4 rounded-md border border-border-default bg-background-surface-100 px-4 py-3 text-sm leading-relaxed text-foreground-light"
	>
		<strong class="text-foreground-default">Sensitive data:</strong> captured state can include
		arguments and returns. Rasputin redacts default secret names and
		<code class="font-mono text-[0.875em]">executionRecorder.redactKeys</code> at ingest by
		property name.
		See <a class="font-medium text-brand-link hover:underline" href={getDocsPath(linkPlatform, 'securityRedaction')}>Redaction</a>
		for ignore comments and what we hide automatically.
	</div>
</section>
