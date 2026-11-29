<script lang="ts">
	import { SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS } from '../lib';
	import { getDocsPath } from '../lib/docs-platform';
	import { recorderConfigOptions } from '../lib/runtime-recorder-content';
	import { sveltekitRecorderConfigExample } from '../lib/sveltekit-runtime-recorder-content';
	import { sveltekitRuntimeRecorderPrompt } from '../lib/sveltekit-runtime-recorder-prompt';
	import DocsCodeBlock from './docs-code-block.svelte';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
	import RuntimeRecorderAdaptiveModeSection from './runtime-recorder-adaptive-mode-section.svelte';
	import RuntimeRecorderSveltekitExecutionsSections from './runtime-recorder-sveltekit-executions-sections.svelte';
</script>


<header class="mb-10">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Instrumentation &amp; executions
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Installation already instruments modules and scopes HTTP. Use this page for other entrypoints and
		recorder tuning.
	</p>
</header>

<div class="space-y-12">
	<section aria-labelledby={SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.id}>
		<h2
			id={SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.automaticInstrumentation.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			The Vite plugin instruments your app. If you need to confirm or adjust that setup, use the prompt
			below.
		</p>
		<DocsCopyPromptButton
			prompt={sveltekitRuntimeRecorderPrompt}
			label="Copy instrumentation prompt"
			copiedLabel="Instrumentation prompt copied"
		/>
	</section>

	<RuntimeRecorderSveltekitExecutionsSections />

	<RuntimeRecorderAdaptiveModeSection />

	<section aria-labelledby={SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.id}>
		<h2
			id={SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.id}
			class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
		>
			{SVELTEKIT_RUNTIME_RECORDER_SETUP_SECTIONS.recorderConfiguration.label}
		</h2>
		<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
			On by default after install. Tune limits, exclusions, and redaction via
			<code class="font-mono text-[0.875em]">node()</code>. Each snapshot is capped at 256 KiB.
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
				code={sveltekitRecorderConfigExample}
				language="typescript"
				copyLabel="Copy recorder configuration"
			/>
		</div>
		<div
			class="mt-4 rounded-md border border-border-default bg-background-surface-100 px-4 py-3 text-sm leading-relaxed text-foreground-light"
		>
			<strong class="text-foreground-default">Sensitive data:</strong> recordings can include arguments
			and returns. Rasputin redacts default secret names and
			<code class="font-mono text-[0.875em]">redactKeys</code> at ingest by property name.
			See <a class="font-medium text-brand-link hover:underline" href={getDocsPath('sveltekit', 'securityRedaction')}>Redaction</a>
			for ignore comments and what we hide automatically.
		</div>
	</section>
</div>
