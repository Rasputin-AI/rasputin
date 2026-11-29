<script lang="ts">
	import { RELEASE_SETUP_SECTIONS } from '../lib';
	import {
		sveltekitFlyDeployFromGitHub,
		sveltekitFlyDeployFromMachine,
		sveltekitFlyDockerfileRelease,
	} from '../lib/sveltekit-configure-content';
	import DocsCodeBlock from './docs-code-block.svelte';
</script>

<section aria-labelledby={RELEASE_SETUP_SECTIONS.flyIoExample.id}>
	<h2
		id={RELEASE_SETUP_SECTIONS.flyIoExample.id}
		class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg"
	>
		{RELEASE_SETUP_SECTIONS.flyIoExample.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Fly usually runs <code class="font-mono text-[0.875em]">vite build</code> inside Docker and then
		starts the Node adapter. The SHA has to be present in that image build and as a runtime env on
		the machine.
	</p>

	<h3
		id={RELEASE_SETUP_SECTIONS.deployingFromYourMachine.id}
		class="mb-2 text-base font-medium"
	>
		{RELEASE_SETUP_SECTIONS.deployingFromYourMachine.label}
	</h3>
	<DocsCodeBlock
		code={sveltekitFlyDeployFromMachine}
		language="bash"
		copyLabel="Copy Fly deploy command"
	/>

	<h3
		id={RELEASE_SETUP_SECTIONS.deployingWithGitHubActions.id}
		class="mt-6 mb-2 text-base font-medium"
	>
		{RELEASE_SETUP_SECTIONS.deployingWithGitHubActions.label}
	</h3>
	<DocsCodeBlock
		code={sveltekitFlyDeployFromGitHub}
		language="yaml"
		copyLabel="Copy GitHub Actions step"
	/>

	<p class="mt-4 mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Copy the build argument into the environment before
		<code class="font-mono text-[0.875em]">vite build</code> so the plugin sees it.
	</p>
	<DocsCodeBlock
		code={sveltekitFlyDockerfileRelease}
		language="bash"
		copyLabel="Copy Dockerfile release lines"
	/>
</section>
