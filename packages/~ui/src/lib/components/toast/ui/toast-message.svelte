<script lang="ts">
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import type { Toast } from '~ui/lib/toasts';
	import Button from '../../button.svelte';
	import { ToastCheckmarkIcon, ToastErrorIcon } from '.';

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
	class={[
		animationClass,
		'flex min-w-0 max-w-sm flex-col gap-4 rounded-md border border-border-toast bg-background-toast p-3 text-sm leading-body text-foreground-default shadow-focus'
	]
		.filter(Boolean)
		.join(' ')}
	style:--factor={factor}
>
	<div class="flex items-center gap-3">
		{#if toast.type === 'error'}
			<ToastErrorIcon />
		{:else if toast.type === 'success'}
			<ToastCheckmarkIcon />
		{:else if toast.type === 'loading'}
			<LoadingSpinnerSvg class="size-5 shrink-0 text-foreground-light" />
		{/if}
		{#if toast.component}
			{@const Component = toast.component}
			<Component {toast} {...componentProps} />
		{:else}
			{@html toast.title}
		{/if}
	</div>

	{#if toast.action}
		<Button class="w-fit" sm onclick={toast.action.onClick}>
			{toast.action.label}
		</Button>
	{/if}
</div>
