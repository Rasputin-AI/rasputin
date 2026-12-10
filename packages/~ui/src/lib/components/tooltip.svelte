<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fade } from 'svelte/transition';
	import Portal from 'svelte-portal';
	import { uuidv7 } from 'uuidv7';
	import { HelpSvg } from '../assets';

	interface Props {
		content: string;
		classes?: {
			container?: string;
			helpIcon?: string;
		};
		children?: Snippet;
		label?: string;
	}

	let { content, classes = {}, children, label }: Props = $props();

	const tooltipId = `tooltip-${uuidv7()}`;

	let open = $state<boolean>(false);
	let anchorEl = $state<HTMLElement>();
	let tooltipEl = $state<HTMLDivElement>();
	let position = $state<{ x: number; y: number }>({ x: 0, y: 0 });
	let positioned = $state<boolean>(false);

	function computeTooltipPosition(
		anchorRect: DOMRect,
		tooltipRect: DOMRect,
		viewportWidth = window.innerWidth,
		viewportHeight = window.innerHeight,
	) {
		const viewPortPadding = 8;
		const gap = 8;

		const maxX = viewportWidth - viewPortPadding;
		const maxY = viewportHeight - viewPortPadding;

		const spaceAbove = anchorRect.top - viewPortPadding;
		const spaceBelow = viewportHeight - anchorRect.bottom - viewPortPadding;

		const preferTop = spaceAbove >= tooltipRect.height + gap || spaceAbove >= spaceBelow;

		let y = preferTop ? anchorRect.top - tooltipRect.height - gap : anchorRect.bottom + gap;

		let x = anchorRect.left + anchorRect.width / 2 - tooltipRect.width / 2;

		x = Math.max(viewPortPadding, Math.min(x, maxX - tooltipRect.width));
		y = Math.max(viewPortPadding, Math.min(y, maxY - tooltipRect.height));

		return { x: Math.round(x), y: Math.round(y) };
	}

	function updatePosition() {
		if (!anchorEl || !tooltipEl) return;
		position = computeTooltipPosition(
			anchorEl.getBoundingClientRect(),
			tooltipEl.getBoundingClientRect(),
		);
		positioned = true;
	}

	function show() {
		open = true;
	}

	function hide() {
		open = false;
		positioned = false;
	}

	$effect(() => {
		if (!open || !anchorEl || !tooltipEl) return;

		positioned = false;
		updatePosition();
		requestAnimationFrame(updatePosition);

		window.addEventListener('scroll', updatePosition, true);
		window.addEventListener('resize', updatePosition);

		return () => {
			window.removeEventListener('scroll', updatePosition, true);
			window.removeEventListener('resize', updatePosition);
		};
	});
</script>

{#if children}
	<span
		bind:this={anchorEl}
		role="group"

		class={['inline-flex min-w-0 max-w-full cursor-help', classes.container]
			.filter(Boolean)
			.join(' ')}
		onmouseenter={show}
		onmouseleave={hide}
		onfocusin={show}
		onfocusout={hide}
	>
		{@render children()}
	</span>
{:else}
	<span class={['inline-flex min-w-0 max-w-full', classes.container].filter(Boolean).join(' ')}>
		<button
			bind:this={anchorEl}
			type="button"
			class={[
				'flex cursor-help items-center justify-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-200',
				!label && 'text-foreground-lighter transition-colors hover:text-foreground-default',
			]}
			aria-describedby={open ? tooltipId : undefined}
			onmouseenter={show}
			onmouseleave={hide}
			onfocus={show}
			onblur={hide}
			onclick={label ? show : undefined}
		>
			{#if label}
				{label}
			{:else}
				<HelpSvg class="{classes.helpIcon} size-4 shrink-0" />
				<span class="sr-only">More information</span>
			{/if}
		</button>
	</span>
{/if}

{#if open && anchorEl}
	<Portal>
		<div
			bind:this={tooltipEl}
			id={tooltipId}
			role="tooltip"
			class={[
				'pointer-events-none fixed z-9999999 w-max max-w-[min(20rem,calc(100vw-1rem))]',
				'text-left',
				'rounded-md border border-border-overlay bg-background-overlay px-2.5 py-1.5',
				'text-xs leading-snug text-foreground-default shadow-md',
				!positioned && 'invisible'
			].join(' ')}
			style:left="{position.x}px"
			style:top="{position.y}px"
			transition:fade={{ duration: 120 }}
		>
			{content}
		</div>
	</Portal>
{/if}
