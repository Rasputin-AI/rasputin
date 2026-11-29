<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '~ui/lib/components';

	interface Props {
		title: string;
		subtitle: string;
		connected: boolean;
		connecting: boolean;
		disabled: boolean;
		optional?: boolean;
		bordered?: boolean;
		icon: Snippet;
		onclick: () => void;
	}

	let {
		title,
		subtitle,
		connected,
		connecting,
		disabled,
		optional = false,
		bordered = true,
		icon,
		onclick,
	}: Props = $props();

	const pillClass = $derived(
		optional
			? 'border-pill-neutral-border bg-pill-neutral-bg text-pill-neutral-fg'
			: 'border-border-brand-button bg-brand-button text-white',
	);
</script>

<div
	class={['flex items-center justify-between gap-4', bordered && 'border-b border-border-default pb-4']}
>
	<div class="flex items-start gap-3">
		{@render icon()}
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<p class="font-medium text-foreground-default">{title}</p>
				<span
					class={[
						'inline-flex shrink-0 items-center rounded-pill border px-2 py-0.5 text-xs font-medium',
						pillClass,
					]}
				>
					{optional ? 'Optional' : 'Required'}
				</span>
			</div>
			<p class="text-sm text-foreground-lighter">{subtitle}</p>
		</div>
	</div>
	<Button sm loading={connecting} {disabled} {onclick}>
		{connected ? 'Connected' : `Connect ${title}`}
	</Button>
</div>
