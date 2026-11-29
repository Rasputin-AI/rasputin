<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		onClose: () => void;
		panelEl: HTMLElement | undefined;
		children: Snippet;
	}

	let { onClose, panelEl = $bindable(), children }: Props = $props();

	const attachOverlay = (element: HTMLElement) => {
		document.body.appendChild(element);
		document.body.style.overflowY = 'hidden';
		return () => {
			document.body.style.removeProperty('overflow-y');
			element.remove();
		};
	};

	const attachPanel = (element: HTMLElement) => {
		panelEl = element;
		element.focus();
		return () => {
			if (panelEl === element) panelEl = undefined;
		};
	};

	const onBackdropClick = (event: MouseEvent) => {
		if (event.target === event.currentTarget) onClose();
	};
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	{@attach attachOverlay}
	class="fixed inset-0 z-200 flex items-center justify-center bg-black/40"
	onclick={onBackdropClick}
>
	<div
		{@attach attachPanel}
		class="flex h-[95dvh] w-[95vw] min-w-0 flex-col overflow-hidden rounded-md border border-border-default bg-background-default shadow-focus outline-none"
		tabindex="-1"
		role="dialog"
		aria-modal="true"
		aria-label="Execution replay"
	>
		{@render children()}
	</div>
</div>
