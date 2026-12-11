<script lang="ts">
	import type { RepoScanPage } from '~core/data-types';
	import { CalendarSvg, CircleCheckSvg, CodeSvg, CubeSvg } from '~ui/lib/assets';
	import {
		formatCount,
		formatScanDate,
		functionsByApp,
		percentOf,
		sumFunctions,
	} from '../lib/describe-scan';
	import ScanFunctionDistribution from './scan-function-distribution.svelte';
	import ScanGithubIcon from './scan-github-icon.svelte';
	import ScanStat from './scan-stat.svelte';

	interface Props {
		scan: RepoScanPage;
	}

	let { scan }: Props = $props();

	const repositoryUrl = $derived(`https://github.com/${scan.repository}`);
	const apps = $derived(functionsByApp(scan));
	const functions = $derived(sumFunctions(apps));
</script>

<section aria-labelledby="scan-metadata-heading">
	<h2 id="scan-metadata-heading" class="text-xl font-medium tracking-tight text-foreground-default">
		About this scan
	</h2>
	<p class="mt-1 text-sm text-foreground-light">
		The results below apply to this code and this version of the Rasputin SDK.
	</p>

	<dl class="mt-6 flex flex-wrap gap-x-12 gap-y-6">
		<ScanStat label="Repository">
			{#snippet icon()}
				<ScanGithubIcon />
			{/snippet}
			<a
				class="text-brand-link underline underline-offset-4"
				href={repositoryUrl}
				target="_blank"
				rel="noopener noreferrer">{scan.repository}</a
			>
		</ScanStat>
		<ScanStat label="Commit">
			{#snippet icon()}
				<ScanGithubIcon />
			{/snippet}
			<a
				class="text-brand-link underline underline-offset-4"
				href="{repositoryUrl}/tree/{scan.commit_sha}"
				target="_blank"
				rel="noopener noreferrer">{scan.commit_sha.slice(0, 7)}</a
			>
		</ScanStat>
		<ScanStat label="Scanned on">
			{#snippet icon()}
				<CalendarSvg class="size-4" />
			{/snippet}
			{formatScanDate(scan.scanned_at)}
		</ScanStat>
		<ScanStat label="SDK version">
			{#snippet icon()}
				<CubeSvg class="size-4" />
			{/snippet}
			{scan.sdk_version}
		</ScanStat>
		{#if apps.length > 0}
			<ScanStat label="Functions found" hint="Counted in the apps Rasputin supports.">
				{#snippet icon()}
					<CodeSvg class="size-4" />
				{/snippet}
				{formatCount(functions.total)}
			</ScanStat>
			<ScanStat label="Can be recorded">
				{#snippet icon()}
					<CircleCheckSvg class="size-4" />
				{/snippet}
				{formatCount(functions.instrumentable)}
				<span class="font-normal text-foreground-lighter">
					{percentOf(functions.instrumentable, functions.total)}%
				</span>
			</ScanStat>
		{/if}
	</dl>

	{#if apps.length > 1}
		<div class="mt-12">
			<ScanFunctionDistribution {apps} />
		</div>
	{/if}
</section>
