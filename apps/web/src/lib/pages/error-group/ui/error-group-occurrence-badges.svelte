<script lang="ts">
	import { EyeSvg, RepeatSvg } from '~ui/lib/assets';
	import { toIsoString } from '~utils/date';
	import { formatCompactAgo, formatOccurrenceCount } from '../lib/format-error-group-header';

	interface Props {
		lastSeenAt: Date | string | null;
		occurrenceCount: number | null;
	}

	let { lastSeenAt, occurrenceCount }: Props = $props();

	const badgeClass =
		'inline-flex items-center gap-2 rounded-md border border-border-button-default bg-transparent px-2.5 py-1 text-xs font-medium tabular-nums text-foreground-light';
</script>

{#if lastSeenAt}
    <span class={badgeClass}>
    	<EyeSvg class="size-3.5 shrink-0" />
    	<time datetime={toIsoString(lastSeenAt)} title={new Date(lastSeenAt).toLocaleString()}>
    		{formatCompactAgo(lastSeenAt)}
    	</time>
    </span>
{/if}

{#if occurrenceCount != null}
    <span class={badgeClass}>
    	<RepeatSvg class="size-3.5 shrink-0" />
    	{formatOccurrenceCount(occurrenceCount)}
    </span>
{/if}
