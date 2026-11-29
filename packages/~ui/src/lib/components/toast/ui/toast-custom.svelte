<script lang="ts">
	import type { Toast } from '~ui/lib/toasts';

	interface Props {
		factor: number;
		animationClass: string;
		toast: Toast;
	}

	let { factor, animationClass, toast }: Props = $props();

	const componentProps = $derived.by(
		() => toast.componentProps as Record<string, unknown> | undefined,
	);
</script>

<div
	class={[animationClass, 'min-w-0 max-w-sm text-sm leading-body text-foreground-default']
		.filter(Boolean)
		.join(' ')}
	style="--factor: {factor};"
>
	{#if toast.component}
		{@const Component = toast.component}
		<Component {toast} {...componentProps} />
	{/if}
</div>
