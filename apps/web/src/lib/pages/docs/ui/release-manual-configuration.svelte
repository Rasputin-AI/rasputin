<script lang="ts">
	import { codingAgentPrompt, RELEASE_SETUP_SECTIONS } from '../lib';
	import { DocsCodeBlock, DocsCopyPromptButton } from '.';
</script>

<section aria-labelledby={RELEASE_SETUP_SECTIONS.manualConfiguration.id}>
	<h2
		id={RELEASE_SETUP_SECTIONS.manualConfiguration.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RELEASE_SETUP_SECTIONS.manualConfiguration.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		If your platform is not listed above, set
		<code class="font-mono text-[0.875em]">RASPUTIN_RELEASE</code> to the full commit SHA during
		deployment and pass it as <code class="font-mono text-[0.875em]">release</code>. It must be
		available at runtime, not only while the application is built.
	</p>
	<DocsCodeBlock
		code="RASPUTIN_RELEASE=fa1eade47b73733d6312d5abfad33ce9e4068081"
		language="bash"
		copyLabel="Copy release variable"
	/>
	<div
		class="mt-4 rounded-md border border-border-default bg-background-surface-100 px-4 py-3 text-sm leading-relaxed text-foreground-light"
	>
		<strong class="text-foreground-default">Tip:</strong> Set this up so every new deployment updates
		<code class="font-mono text-[0.875em]">RASPUTIN_RELEASE</code> automatically. A fixed SHA will
		associate future errors with the wrong release.
	</div>
	<div class="mt-4">
		<DocsCopyPromptButton
			prompt={codingAgentPrompt}
			label="Copy configuration prompt"
			copiedLabel="Configuration prompt copied"
		/>
	</div>
</section>
