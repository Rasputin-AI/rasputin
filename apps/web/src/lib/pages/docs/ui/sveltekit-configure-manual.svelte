<script lang="ts">
	import { RELEASE_SETUP_SECTIONS } from '../lib';
	import { sveltekitManualReleaseExample } from '../lib/sveltekit-configure-content';
	import { sveltekitConfigureReleasesPrompt } from '../lib/sveltekit-configure-prompt';
	import DocsCodeBlock from './docs-code-block.svelte';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
</script>

<section aria-labelledby={RELEASE_SETUP_SECTIONS.manualConfiguration.id}>
	<h2
		id={RELEASE_SETUP_SECTIONS.manualConfiguration.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RELEASE_SETUP_SECTIONS.manualConfiguration.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If your host is not listed above, set
		<code class="font-mono text-[0.875em]">RASPUTIN_RELEASE</code> to the full commit SHA during the
		build and on the running Node process.
	</p>
	<DocsCodeBlock
		code={sveltekitManualReleaseExample}
		language="bash"
		copyLabel="Copy release variables"
	/>
	<p class="mt-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Set <code class="font-mono text-[0.875em]">RASPUTIN_PROJECT_API_KEY</code> as a server secret and
		pass it to the Vite plugin and to <code class="font-mono text-[0.875em]">node()</code>. Never
		prefix it with <code class="font-mono text-[0.875em]">PUBLIC_</code>.
	</p>
	<div
		class="mt-4 rounded-md border border-border-default bg-background-surface-100 px-4 py-3 text-sm leading-relaxed text-foreground-light"
	>
		<strong class="text-foreground-default">Tip:</strong> Set this up so every new deployment updates
		the SHA automatically. A fixed SHA will associate future errors with the wrong release.
	</div>
	<div class="mt-4">
		<DocsCopyPromptButton
			prompt={sveltekitConfigureReleasesPrompt}
			label="Copy configuration prompt"
			copiedLabel="Configuration prompt copied"
		/>
	</div>
</section>
