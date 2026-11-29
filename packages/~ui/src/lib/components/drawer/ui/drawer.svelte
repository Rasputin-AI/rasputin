<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { createDrawerResize } from '../lib/create-drawer-resize.svelte';
	import { createExclusiveDrawer } from '../lib/create-exclusive-drawer.svelte';
	import { focusDrawer } from '../lib/focus-drawer';
	import DrawerContent from '../ui/drawer-content.svelte';
	import DrawerResizeHandle from './drawer-resize-handle.svelte';

	interface Props {
		open: boolean;
		onClose: () => void;
		side?: 'left' | 'right';
		/** Keep the drawer in layout flow instead of overlaying the page. */
		inline?: boolean;
		/** Allow resizing from the drawer's inner edge. */
		resizable?: boolean;
		minWidth?: number;
		maxWidth?: number;
		title?: string;
		ariaLabel?: string;
		ignoreClickOutside?: boolean;
		class?: string;
		widthClass?: string;
		bodyClass?: string;
		children: Snippet;
		footer?: Snippet;
	}

	let {
		open,
		onClose,
		side = 'right',
		inline = false,
		resizable = false,
		minWidth = 288,
		maxWidth,
		title,
		ariaLabel = 'Drawer',
		ignoreClickOutside = false,
		class: className = '',
		widthClass = 'w-md',
		bodyClass = 'px-5 py-4',
		children,
		footer,
	}: Props = $props();

	let panel = $state<HTMLElement>();

	const titleId = $props.id();
	const exclusive = createExclusiveDrawer(
		() => open,
		() => onClose(),
		() => inline,
	);
	const shown = $derived(exclusive.shown);

	const resize = createDrawerResize(() => ({
		panel,
		side,
		inline,
		minWidth,
		maxWidth,
		enabled: shown && resizable,
	}));

	const panelWidth = $derived(
		resizable && resize.width !== undefined ? `${resize.width}px` : undefined,
	);

	const borderClass = $derived(side === 'right' ? 'border-l' : 'border-r');
	const positionClass = $derived(side === 'right' ? 'right-0' : 'left-0');
	const flyX = $derived(side === 'right' ? '100%' : '-100%');

	const handleBackdropClick = (event: MouseEvent) => {
		if (event.target === event.currentTarget && !ignoreClickOutside) onClose();
	};

	$effect(() => {
		if (!shown || inline) return;
		document.body.style.overflowY = 'hidden';
		return () => {
			document.body.style.removeProperty('overflow-y');
		};
	});
</script>

{#snippet contents()}
	{#if shown && resizable}
		<DrawerResizeHandle {resize} {side} label={title ?? ariaLabel} />
	{/if}
	<DrawerContent {title} {titleId} {side} {onClose} {bodyClass} {children} {footer} />
{/snippet}

{#if inline}
	<div
		class={[
			'flex h-full min-h-0 shrink-0 flex-col overflow-hidden',
			!resize.dragging && 'transition-[width] duration-250 ease-out',
			shown ? `${widthClass} max-w-full` : 'pointer-events-none w-0',
		]}
		style:width={shown ? panelWidth : undefined}
		aria-hidden={!shown}
	>
		<div
			bind:this={panel}
			class={[
				'relative flex h-full max-w-full shrink-0 flex-col overflow-hidden border-border-default bg-background-default text-foreground-default',
				widthClass, borderClass, className,
			]}
			style:width={panelWidth}
			role="region"
			aria-label={title ? undefined : ariaLabel}
			aria-labelledby={title ? titleId : undefined}
		>
			{@render contents()}
		</div>
	</div>
{:else if shown}
	<div
		class="fixed inset-0 z-200 overflow-hidden"
		in:fade={{ duration: 150 }}
		out:fade={{ duration: 150 }}
		role="presentation"
	>
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div class="absolute inset-0 bg-black/40 backdrop-blur-xs" onclick={handleBackdropClick}></div>
		<div
			bind:this={panel}
			class={[
				'fixed inset-y-0 z-1 flex max-w-full flex-col overflow-hidden border-border-default bg-background-default text-foreground-default shadow-focus',
				widthClass, borderClass, positionClass, className,
			]}
			style:width={panelWidth}
			role="dialog"
			tabindex="-1"
			aria-modal="true"
			aria-label={title ? undefined : ariaLabel}
			aria-labelledby={title ? titleId : undefined}
			in:fly={{ x: flyX, duration: 250 }}
			out:fly={{ x: flyX, duration: 200 }}
			{@attach (element) => focusDrawer(element, () => onClose())}
		>
			{@render contents()}
		</div>
	</div>
{/if}
