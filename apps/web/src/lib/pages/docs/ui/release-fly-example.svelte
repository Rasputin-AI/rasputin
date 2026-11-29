<script lang="ts">
	import { RELEASE_SETUP_SECTIONS } from '../lib';
	import { DocsCodeBlock } from '.';

	const flyDeployFromGitHub = `- name: Deploy
  run: flyctl deploy --env RASPUTIN_RELEASE="$GITHUB_SHA"`;
</script>

<section aria-labelledby={RELEASE_SETUP_SECTIONS.flyIoExample.id}>
	<h2 id={RELEASE_SETUP_SECTIONS.flyIoExample.id} class="mb-2 text-xl font-medium tracking-[-0.02em] sm:text-lg">
		{RELEASE_SETUP_SECTIONS.flyIoExample.label}
	</h2>
	<p class="mb-4 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Fly deployments need to pass the SHA into the running machine. Choose the example that matches
		your deployment.
	</p>

	<h3 id={RELEASE_SETUP_SECTIONS.deployingFromYourMachine.id} class="mb-2 text-base font-medium">{RELEASE_SETUP_SECTIONS.deployingFromYourMachine.label}</h3>
	<DocsCodeBlock code='fly deploy --env RASPUTIN_RELEASE="$(git rev-parse HEAD)"' language="bash" copyLabel="Copy Fly deploy command" />

	<h3 id={RELEASE_SETUP_SECTIONS.deployingWithGitHubActions.id} class="mt-6 mb-2 text-base font-medium">{RELEASE_SETUP_SECTIONS.deployingWithGitHubActions.label}</h3>
	<DocsCodeBlock code={flyDeployFromGitHub} language="yaml" copyLabel="Copy GitHub Actions step" />

	<p class="mt-3 max-w-2xl leading-relaxed text-foreground-light sm:text-sm">
		Do not pass the SHA only as a Fly or Docker build argument. Build arguments are not automatically
		available to the running container.
	</p>
</section>
