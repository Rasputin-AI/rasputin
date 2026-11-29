<script lang="ts">
	import Portal from 'svelte-portal';
	import { type Toast as ToastType, toasts } from '~ui/lib/toasts';
	import ToastWrapper from './toast-wrapper.svelte';

	const GUTTER = 8;
	const DEFAULT_OFFSET = 16;

	type ToastWithOffset = ToastType & { offset: number };

	const heights = $state<Record<string, number>>({});

	const setHeight = (id: string, height: number) => {
		if (heights[id] === height) return;
		heights[id] = height;
	};

	const calculateOffset = (toast: ToastType, all: ToastType[]): number => {
		const extra = toast.edgeInsetExtraPx ?? 0;
		const position = toast.position;
		const siblings = all.filter((t) => t.position === position);
		if (!siblings.length) return DEFAULT_OFFSET + extra;

		// Newest-first ordering: compute offsets as if siblings are
		// sorted from latest -> earliest, so the latest toast is
		// closest to the edge (smallest offset).
		const ordered = siblings.slice().reverse();

		const index = ordered.findIndex((t) => t.id === toast.id);
		if (index === -1) return DEFAULT_OFFSET + extra;

		const previous = ordered.slice(0, index);

		const offset =
			DEFAULT_OFFSET +
			previous.reduce((acc, t) => {
				const h = heights[t.id] ?? 0;
				return acc + h + GUTTER;
			}, 0);

		return offset + extra;
	};

	const domToasts = $derived.by<ToastWithOffset[]>(() =>
		$toasts.map((toast) => ({
			...toast,
			offset: calculateOffset(toast, $toasts),
		})),
	);
</script>

{#if domToasts.length}
	<Portal>
		<div class="pointer-events-none fixed inset-0 z-9999999">
			{#each domToasts as toast (toast.id)}
				<ToastWrapper {toast} setHeight={(height) => setHeight(toast.id, height)} />
			{/each}
		</div>
	</Portal>
{/if}
