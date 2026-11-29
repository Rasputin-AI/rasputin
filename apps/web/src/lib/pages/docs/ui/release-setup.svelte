<script lang="ts">
	import { page } from '$app/state';
	import { getDocsLinkPlatform, getDocsTrackSdkLabel } from '../lib/docs-platform';
	import { ReleaseFlyExample, ReleaseManualConfiguration, ReleasePlatformVariables } from '.';

	const linkPlatform = $derived(getDocsLinkPlatform(page.url.pathname));
	const sdkLabel = $derived(getDocsTrackSdkLabel(linkPlatform));
	const description = $derived(
		`Map ${sdkLabel} errors to the git SHA in production by exposing the commit when your service runs.`,
	);
</script>

<header class="mb-12 sm:mb-6">
	<h1 class="mb-3 text-[1.75em] leading-none font-medium tracking-[-0.04em] sm:text-2xl">
		Configure releases
	</h1>
	<p class="max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		{description}
	</p>
</header>

<div
	class="mb-12 rounded-md border border-brand-300 bg-background-surface-100 px-5 py-4 sm:px-4 sm:py-3 sm:text-sm"
>
	<p class="m-0 leading-relaxed">
		<strong>Required:</strong> pass a full Git commit SHA as
		<code class="font-mono text-[0.875em]">release</code>. If you omit it, the SDK does not send
		events.
	</p>
</div>

<div class="space-y-12">
	<ReleasePlatformVariables />
	<ReleaseManualConfiguration />
	<ReleaseFlyExample />
</div>
