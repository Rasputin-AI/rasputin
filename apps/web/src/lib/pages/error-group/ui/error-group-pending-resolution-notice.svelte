<script lang="ts">
	import type { ErrorGroupDetailSchema } from '~core/data-types';
	import { CircleCheckSvg } from '~ui/lib/assets';

	interface Props {
		group: ErrorGroupDetailSchema;
	}

	let { group }: Props = $props();
</script>

{#if group.pending_resolution_type === 'next_deploy'}
	<div
		class="flex items-center gap-3 rounded-md border border-pill-info-border bg-pill-info-bg px-3 py-2.5"
		role="status"
	>
		<CircleCheckSvg class="size-4 shrink-0 text-pill-info-fg" />
		<p class="text-sm leading-relaxed text-foreground-default">
			This error has been set to be resolved in the next upcoming release.
		</p>
	</div>
{:else if group.pending_resolution_type === 'commit' && group.pending_resolution_commit_sha}
	<div
		class="flex items-center gap-3 rounded-md border border-pill-info-border bg-pill-info-bg px-3 py-2.5"
		role="status"
	>
		<CircleCheckSvg class="size-4 shrink-0 text-pill-info-fg" />
		<p class="text-sm leading-relaxed text-foreground-default">
			This error has been set to be resolved when commit
			<code class="font-mono text-foreground-light">{group.pending_resolution_commit_sha}</code>
			is deployed.
		</p>
	</div>
{/if}
