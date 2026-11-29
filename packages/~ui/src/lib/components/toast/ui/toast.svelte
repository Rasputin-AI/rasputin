<script lang="ts">
	import type { Toast } from '~ui/lib/toasts';
	import { ToastCustom, ToastMessage } from '.';

	interface ToastProps {
		toast: Toast;
	}

	let { toast }: ToastProps = $props();

	const prefersReducedMotion = () =>
		typeof window !== 'undefined' &&
		window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

	const isHorizontal = $derived.by(
		() => toast.position.includes('left') || toast.position.includes('right'),
	);

	const factor = $derived.by(() => {
		if (isHorizontal) {
			const right = toast.position.includes('right');
			return right ? 1 : -1;
		}

		const top = toast.position.includes('top');
		return top ? 1 : -1;
	});

	const animationClass = $derived.by(() => {
		const visible = toast.visible ?? true;

		if (prefersReducedMotion()) {
			return visible ? 'toast--fade-in' : 'toast--fade-out';
		}

		if (isHorizontal) {
			return visible ? 'toast--enter-horizontal' : 'toast--exit-horizontal';
		}

		return visible ? 'toast--enter-vertical' : 'toast--exit-vertical';
	});
</script>

{#if toast.type === 'custom'}
	<ToastCustom {factor} {animationClass} {toast} />
{:else}
	<ToastMessage {factor} {animationClass} {toast} />
{/if}
