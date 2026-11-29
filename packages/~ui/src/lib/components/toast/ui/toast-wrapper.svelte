<script lang="ts">
	import { type Toast as ToastType, toasts } from '~ui/lib/toasts';
	import { Toast } from '..';

	type ToastWithOffset = ToastType & { offset: number };

	interface Props {
		toast: ToastWithOffset;
		setHeight: (height: number) => void;
	}

	let { toast, setHeight }: Props = $props();

	let clientHeight: number | undefined = $state();

	const top = $derived(toast.position.includes('top') ? 0 : null);
	const bottom = $derived(toast.position.includes('bottom') ? 0 : null);
	const factor = $derived(toast.position.includes('top') ? 1 : -1);
	const isCenter = $derived(toast.position.includes('center'));
	const isRight = $derived(toast.position.includes('right'));
	const isLeft = $derived(toast.position.includes('left'));

	// bind:clientHeight is often still undefined when onMount runs; stacking
	// needs the measured height whenever layout updates.
	$effect(() => {
		if (clientHeight !== undefined) {
			setHeight(clientHeight);
		}
	});
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:clientHeight
	class="toast-wrapper"
	class:toast-wrapper--active={toast.visible ?? true}
	class:toast-wrapper--transition={true}
	style:--factor={factor}
	style:--offset={toast.offset}
	style:top
	style:bottom
	class:toast-wrapper--left={isLeft && !isCenter}
	class:toast-wrapper--right={isRight && !isCenter}
	class:toast-wrapper--center={isCenter}
	onmouseenter={() => toast.pauseOnHover && toasts.pause(toast.id)}
	onmouseleave={() => toast.pauseOnHover && toasts.resume(toast.id)}
>
	<Toast {toast} />
</div>

<style>
	.toast-wrapper {
		position: absolute;
		display: flex;
		width: max-content;
		max-width: 100%;
		transform: translateY(calc(var(--offset, 16) * var(--factor) * 1px));
	}

	.toast-wrapper--left {
		left: 1rem;
	}

	.toast-wrapper--right {
		right: 1rem;
	}

	.toast-wrapper--center {
		right: 1rem;
		left: 1rem;
		width: auto;
		justify-content: center;
	}

	.toast-wrapper--transition {
		transition: transform 230ms cubic-bezier(0.21, 1.02, 0.73, 1);
	}

	.toast-wrapper--active {
		z-index: 101;
	}

	.toast-wrapper--active > :global(*) {
		pointer-events: auto;
	}

	:global(.toast--fade-in) {
		animation: toast-fade-in 200ms ease forwards;
	}

	:global(.toast--fade-out) {
		animation: toast-fade-out 180ms ease forwards;
	}

	:global(.toast--enter-vertical) {
		animation: toast-enter-vertical 230ms cubic-bezier(0.21, 1.02, 0.73, 1) forwards;
	}

	:global(.toast--exit-vertical) {
		animation: toast-exit-vertical 200ms ease-in forwards;
	}

	:global(.toast--enter-horizontal) {
		animation: toast-enter-horizontal 230ms cubic-bezier(0.21, 1.02, 0.73, 1) forwards;
	}

	:global(.toast--exit-horizontal) {
		animation: toast-exit-horizontal 200ms ease-in forwards;
	}

	@keyframes toast-fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes toast-fade-out {
		from {
			opacity: 1;
		}
		to {
			opacity: 0;
		}
	}

	@keyframes toast-enter-vertical {
		from {
			opacity: 0;
			transform: translateY(calc(var(--factor, 1) * -0.75rem));
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes toast-exit-vertical {
		from {
			opacity: 1;
			transform: translateY(0);
		}
		to {
			opacity: 0;
			transform: translateY(calc(var(--factor, 1) * -0.5rem));
		}
	}

	@keyframes toast-enter-horizontal {
		from {
			opacity: 0;
			transform: translateX(calc(var(--factor, 1) * 0.75rem));
		}
		to {
			opacity: 1;
			transform: translateX(0);
		}
	}

	@keyframes toast-exit-horizontal {
		from {
			opacity: 1;
			transform: translateX(0);
		}
		to {
			opacity: 0;
			transform: translateX(calc(var(--factor, 1) * 0.75rem));
		}
	}
</style>
