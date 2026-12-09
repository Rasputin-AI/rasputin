<script lang="ts">
	import type { ErrorGroupHistoryItem } from '~core/data-types';
	import { ArrowNarrowRightSvg, SearchSparkleSvg } from '~ui/lib/assets';
	import { formatLiveInvestigation } from '../lib/format-error-group-history';

	interface Props {
		episode: Extract<ErrorGroupHistoryItem, { kind: 'episode' }>;
		href: string;
	}

	let { episode, href }: Props = $props();

	const live = $derived(formatLiveInvestigation(episode, href));
</script>

<a
	class="flex items-center justify-between gap-3 rounded-md border px-4 py-3 {live.boxClass}"
	href={live.href}
>
	<div class="flex min-w-0 items-center gap-3">
		<div
			class="flex size-9 shrink-0 items-center justify-center rounded-sm border bg-background-surface-100 {live.iconClass}"
			aria-hidden="true"
		>
			<SearchSparkleSvg class="size-4" />
		</div>
		<div class="min-w-0 space-y-0.5">
			<p class="text-sm font-medium text-foreground-default">{live.title}</p>
			<p class="text-xs text-foreground-light">{live.started}</p>
		</div>
	</div>
	<span class="inline-flex shrink-0 items-center gap-1 text-sm text-foreground-default">
		View
		<ArrowNarrowRightSvg class="size-4" />
	</span>
</a>
