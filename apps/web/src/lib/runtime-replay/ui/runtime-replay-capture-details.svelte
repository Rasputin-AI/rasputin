<script lang="ts">
	import { captureHealthSections, type ReplayCaptureHealth } from '../lib';
	import type { RuntimeReplayHeader } from '../lib/format-runtime-replay-header';
	import RuntimeReplayHealthFacet from './runtime-replay-health-facet.svelte';

	interface Props {
		header: RuntimeReplayHeader;
		health: ReplayCaptureHealth;
	}

	let { header, health }: Props = $props();

	const sections = $derived(captureHealthSections(health));
	const started = $derived(
		header.startedAt == null ? null : new Date(header.startedAt).toLocaleString(),
	);
</script>

<div class="p-3">
	<div class="mb-3 border-b border-border-default pb-3">
		<div class="mb-1 text-[11px] font-medium tracking-[0.08em] text-foreground-lighter uppercase">
			Capture details
		</div>
		<p class="text-xs leading-relaxed text-pretty text-foreground-lighter">
			What you can debug from this stored execution.
		</p>
	</div>

	{#each sections as section (section.title)}
		<div class="mb-2">
			<div class="px-2 pb-1 text-[11px] font-medium tracking-[0.08em] text-foreground-lighter uppercase">
				{section.title}
			</div>
			<ul class="space-y-1">
				{#each section.facets as facet (facet.label)}
					<RuntimeReplayHealthFacet {facet} />
				{/each}
			</ul>
		</div>
	{/each}

	<div
		class="mt-3 border-t border-border-default pt-3 font-mono text-[11px] leading-relaxed text-foreground-lighter"
	>
		<div>id · {header.executionId}</div>
		{#if started}
			<div>started · {started}</div>
		{/if}
	</div>
</div>
