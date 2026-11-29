<script lang="ts">
	import type { Snippet } from 'svelte';
	import { scale } from 'svelte/transition';

	type Align = 'start' | 'end';
	type Side = 'top' | 'bottom';

	interface Props {
		open: boolean;
		onClose: () => void;
		/** Trigger element used for positioning and outside-click exclusion. */
		anchor?: HTMLElement | null;
		align?: Align;
		side?: Side;
		/** Extra horizontal offset in px (negative moves left). */
		offsetX?: number;
		/** Extra vertical offset in px (negative moves up). */
		offsetY?: number;
		class?: string;
		children: Snippet;
	}

	let {
		open,
		onClose,
		anchor = null,
		align = 'end',
		side = 'bottom',
		offsetX = 0,
		offsetY = 0,
		class: className = '',
		children,
	}: Props = $props();

	const GAP = 4;

	let popupEl = $state<HTMLDivElement>();
	let position = $state({ x: 0, y: 0 });
	let positioned = $state(false);

	const transformOrigin = $derived(
		`${side === 'bottom' ? 'top' : 'bottom'} ${align === 'end' ? 'right' : 'left'}`,
	);

	const updatePosition = (): boolean => {
		if (!open || !anchor || !popupEl) return false;

		const popupWidth = popupEl.offsetWidth;
		const popupHeight = popupEl.offsetHeight;
		if (popupWidth === 0 || popupHeight === 0) return false;

		const anchorRect = anchor.getBoundingClientRect();
		const y = side === 'bottom' ? anchorRect.bottom + GAP : anchorRect.top - popupHeight - GAP;
		const x = (align === 'end' ? anchorRect.right - popupWidth : anchorRect.left) + offsetX;

		position = {
			x: Math.round(x),
			y: Math.round(y + offsetY),
		};
		positioned = true;
		return true;
	};

	$effect(() => {
		if (!open) {
			positioned = false;
			return;
		}

		if (!anchor || !popupEl) return;

		void side;
		void align;
		void offsetX;
		void offsetY;

		const frames: number[] = [];
		updatePosition();
		frames.push(
			requestAnimationFrame(() => {
				updatePosition();
				frames.push(requestAnimationFrame(updatePosition));
			}),
		);

		const resizeObserver = new ResizeObserver(() => {
			updatePosition();
		});
		resizeObserver.observe(popupEl);

		function onScroll(e: Event) {
			if (popupEl?.contains(e.target as Node)) return;
			updatePosition();
		}

		window.addEventListener('scroll', onScroll, true);
		window.addEventListener('resize', updatePosition);

		return () => {
			for (const frame of frames) cancelAnimationFrame(frame);
			resizeObserver.disconnect();
			window.removeEventListener('scroll', onScroll, true);
			window.removeEventListener('resize', updatePosition);
		};
	});

	$effect(() => {
		if (!open) return;

		function onPointerDown(e: PointerEvent) {
			const target = e.target as Node;
			if (popupEl?.contains(target) || anchor?.contains(target)) return;
			onClose();
		}

		document.addEventListener('pointerdown', onPointerDown);
		return () => document.removeEventListener('pointerdown', onPointerDown);
	});
</script>

{#if open && anchor}
	<div
		bind:this={popupEl}
		class="fixed z-50"
		class:invisible={!positioned}
		style:left="{position.x}px"
		style:top="{position.y}px"
	>
		<div
			class={[
				'min-w-48 overflow-hidden rounded-md border border-border-overlay bg-background-overlay shadow-md',
				className,
			]
				.filter(Boolean)
				.join(' ')}
			style:transform-origin={transformOrigin}
			in:scale={{ start: 0.95, duration: 150 }}
		>
			{@render children()}
		</div>
	</div>
{/if}
