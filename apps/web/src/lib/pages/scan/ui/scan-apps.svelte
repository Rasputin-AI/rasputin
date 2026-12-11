<script lang="ts">
	import type { RepoScanPage } from '~core/data-types';
	import { isSupported, sortedApps } from '../lib/describe-scan';
	import ScanAppRow from './scan-app-row.svelte';

	interface Props {
		scan: RepoScanPage;
	}

	let { scan }: Props = $props();

	const apps = $derived(sortedApps(scan));
	const supportedCount = $derived(apps.filter(isSupported).length);
</script>

<section aria-labelledby="scan-apps-heading">
	<h2 id="scan-apps-heading" class="text-xl font-medium tracking-tight text-foreground-default">
		Apps we found in {scan.name}
	</h2>
	<p class="mt-1 text-sm text-foreground-light">
		Rasputin supports {supportedCount} of {apps.length}. Open an app to see the details.
	</p>

	<div class="mt-6 space-y-3">
		{#each apps as app (app.path)}
			<ScanAppRow {scan} {app} />
		{/each}
	</div>
</section>
