<script lang="ts">
	import { page } from '$app/state';
	import { isMobile } from '~utils/platform-info';
	import { getInstallationConfigurationPrompt } from '../lib';
	import { getDocsLinkPlatform, getDocsPath, getDocsTrackSdkLabel } from '../lib/docs-platform';
	import DocsCopyPromptButton from './docs-copy-prompt-button.svelte';
	import InstallationChecklist from './installation-checklist.svelte';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const prompt = $derived(getInstallationConfigurationPrompt(linkPlatform));
	const sdkLabel = $derived(getDocsTrackSdkLabel(linkPlatform));
	const description = $derived(
		`Install the Rasputin ${sdkLabel} SDK on a long-running Node.js or Bun server. Set a release and create a client to capture production errors.`,
	);
</script>

<header class="mb-10">
	<h1
		class="mb-3 flex items-center justify-between gap-2 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl"
	>
		Installation
		{#if !isMobile}
			<DocsCopyPromptButton
				{prompt}
				label="Copy installation prompt"
				copiedLabel="Installation prompt copied"
			/>
		{/if}
	</h1>
	<p class="max-w-xl text-lg leading-relaxed text-foreground-light sm:text-base">
		{description} Not sure your setup works?
		<a
			class="font-medium text-brand-link hover:underline"
			href={getDocsPath(linkPlatform, 'compatibility')}>Check compatibility</a
		>.
	</p>
	{#if isMobile}
		<DocsCopyPromptButton
			class="mt-2"
			{prompt}
			label="Copy installation prompt"
			copiedLabel="Installation prompt copied"
		/>
	{/if}
</header>

<InstallationChecklist />
