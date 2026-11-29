<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		align?: 'left' | 'right';
		width?: number;
		onClose: () => void;
		children: Snippet;
	}

	let { align = 'left', width = 280, onClose, children }: Props = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="fixed inset-0 z-50" onclick={onClose}></div>
<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class={[
		'absolute top-full z-200 mt-1.5 rounded-lg border border-border-strong bg-background-default shadow-2xl',
		align === 'right' ? 'right-0' : 'left-0',
	]}
	style:width="{width}px"
	onclick={(event) => event.stopPropagation()}
>
	{@render children()}
</div>
