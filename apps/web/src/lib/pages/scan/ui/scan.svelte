<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { RepoScanPage } from '~core/data-types';
	import { Head, Wrapper } from '~ui/lib/components';
	import ScanApps from './scan-apps.svelte';
	import ScanHeader from './scan-header.svelte';
	import ScanMetadata from './scan-metadata.svelte';

	interface Props {
		scan: RepoScanPage;
	}

	let { scan }: Props = $props();
</script>

<Head
	title="Rasputin scan of {scan.name}"
	description="What Rasputin can record in {scan.name}'s public code."
/>

<svelte:head>
	<!-- These pages are about other companies and are shared by link, not found by search. -->
	<meta name="robots" content="noindex" />
</svelte:head>

<a class="contents sm:hidden" href={ROUTES.web.root}>
	<img
		draggable="false"
		src="/logos/rasputin-logo-transparent-bg-v1.png"
		alt="Rasputin"
		class="fixed top-6 left-6 z-10 h-8 w-8 -rotate-7 select-none"
	/>
</a>

<Wrapper class="overflow-y-auto" flush>
	<main>
		{#if !scan.published_at}
			<p
				class="bg-pill-warning-bg px-4 py-2 text-center text-sm text-pill-warning-fg"
			>
				Unpublished preview. Only visible in development.
			</p>
		{/if}

		<ScanHeader {scan} />

		<div class="mx-auto w-full max-w-5xl space-y-20 px-8 pt-10 pb-20 sm:space-y-16 sm:px-5">
			<ScanMetadata {scan} />

			<ScanApps {scan} />
		</div>
	</main>
</Wrapper>
