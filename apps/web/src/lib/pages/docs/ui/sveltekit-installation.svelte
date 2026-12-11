<script lang="ts">
	import { isMobile } from '~utils/platform-info';
	import { getDocsPath } from '../lib/docs-platform';
	import { sveltekitInstallationConfigurationPrompt } from '../lib/sveltekit-installation-configuration-prompt';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
	import SveltekitInstallationChecklist from './sveltekit-installation-checklist.svelte';
</script>

<header class="mb-10">
	<h1
		class="mb-3 flex items-center justify-between gap-2 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl"
	>
		Installation
		{#if !isMobile}
			<DocsCopyPromptButton
				prompt={sveltekitInstallationConfigurationPrompt}
				label="Copy installation prompt"
				copiedLabel="Installation prompt copied"
			/>
		{/if}
	</h1>
	<p class="max-w-xl text-lg leading-relaxed text-foreground-light sm:text-base">
		Install the SvelteKit SDK, add the Vite plugin, and wire server hooks. Production needs
		adapter-node.
		Not sure your setup works?
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath('sveltekit', 'compatibility')}>Check compatibility</a
		>.
	</p>
	{#if isMobile}
		<DocsCopyPromptButton
			class="mt-2"
			prompt={sveltekitInstallationConfigurationPrompt}
			label="Copy installation prompt"
			copiedLabel="Installation prompt copied"
		/>
	{/if}
</header>

<SveltekitInstallationChecklist />
