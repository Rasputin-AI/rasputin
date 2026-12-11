<script lang="ts">
	import type { RepoScanPage } from '~core/data-types';
	import { ChevronRightSvg } from '~ui/lib/assets';
	import { isSupported, type ScanApp, technologies } from '../lib/describe-scan';
	import ScanAppDetails from './scan-app-details.svelte';
	import ScanCoverageRing from './scan-coverage-ring.svelte';

	interface Props {
		scan: RepoScanPage;
		app: ScanApp;
	}

	let { scan, app }: Props = $props();

	let open = $state(false);

	const id = $props.id();
</script>

{#snippet status()}
	{#if isSupported(app)}
		<span
			class="shrink-0 rounded-pill border border-pill-success-border bg-pill-success-bg px-2.5 py-0.5 text-xs font-medium text-pill-success-fg"
		>
			Supported
		</span>
	{:else}
		<span
			class="shrink-0 rounded-pill border border-pill-neutral-border bg-pill-neutral-bg px-2.5 py-0.5 text-xs font-medium text-pill-neutral-fg"
		>
			Not supported
		</span>
	{/if}
{/snippet}

<div>
	<button
		type="button"
		id="{id}-app"
		class="flex w-full cursor-pointer items-center gap-5 py-5 text-left sm:gap-3"
		aria-expanded={open}
		aria-controls="{id}-details"
		onclick={() => (open = !open)}
	>
		<ScanCoverageRing {app} />

		<span class="min-w-0 flex-1">
			<span class="block truncate font-mono text-base text-foreground-default">{app.path}</span>
			<span class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
				{#each technologies(app) as technology (technology.name)}
					<span class="flex items-center gap-1.5 text-sm text-foreground-light">
						{#if technology.logoSrc}
							<img src={technology.logoSrc} alt="" class="size-4 object-contain" />
						{/if}
						{technology.name}
					</span>
				{/each}
			</span>
			<span class="mt-2 hidden sm:block">
				{@render status()}
			</span>
		</span>

		<span class="shrink-0 sm:hidden">
			{@render status()}
		</span>

		<ChevronRightSvg
			class="size-4 shrink-0 text-foreground-lighter motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out {open
				? 'rotate-90'
				: ''}"
		/>
	</button>

	<div
		id="{id}-details"
		role="region"
		aria-labelledby="{id}-app"
		inert={!open}
		class={[
			'grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 motion-safe:ease-out',
			open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
		]}
	>
		<div class="overflow-hidden">
			<ScanAppDetails {scan} {app} />
		</div>
	</div>
</div>
