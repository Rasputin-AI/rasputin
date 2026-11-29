<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { LoadingSpinnerSvg } from '../assets';

	interface Props extends Omit<HTMLButtonAttributes, 'class' | 'type'> {
		primary?: boolean;
		destructive?: boolean;
		sm?: boolean;
		md?: boolean;
		/** Equal padding on all sides (e.g. for icon-only buttons). */
		square?: boolean;
		circle?: boolean;
		pill?: boolean;
		loading?: boolean;
		icon?: Snippet;
		class?: string;
		children?: Snippet;
		type?: HTMLButtonAttributes['type'];
	}

	let {
		class: className = '',
		primary = false,
		destructive = false,
		sm = false,
		md = false,
		pill = false,
		square = false,
		circle = false,
		loading = false,
		icon,
		children,
		type = 'button',
		disabled = false,
		...restProps
	}: Props = $props();

	const variantClass = $derived(
		destructive
			? 'border-destructive-200 bg-destructive-500 text-white hover:border-destructive-100 hover:bg-destructive-300'
			: primary
				? 'border-border-brand-button bg-brand-button text-white hover:border-border-brand-button-hover hover:bg-brand-button-hover'
				: 'border-border-button-default bg-button-default text-foreground-default hover:border-border-button-hover',
	);

	const size = $derived(sm ? 'sm' : md ? 'md' : 'default');

	const radiusClass = $derived(circle ? 'rounded-full' : pill ? 'rounded-pill' : 'rounded-md');

	const sizeClass = $derived(
		square || circle
			? {
					sm: 'p-2.5 text-xs',
					md: 'p-1.5 text-sm',
					default: 'p-2 text-sm',
				}[size]
			: {
					sm: 'px-2.5 py-1 text-xs',
					md: 'px-2.5 py-1.5 text-sm',
					default: 'px-4 py-2 text-sm',
				}[size],
	);
</script>

<button
  {type}
  disabled={loading || disabled}
  aria-busy={loading ? true : undefined}
  class={[
    "inline-flex cursor-pointer items-center justify-center gap-2 border font-medium transition-[color,background-color,border-color]",
    radiusClass,
    "disabled:cursor-not-allowed disabled:opacity-50",
    sizeClass,
    variantClass,
    className,
  ]
    .filter(Boolean)
    .join(" ")}
  {...restProps}
>
  {#if loading}
    <LoadingSpinnerSvg class="size-[1em]" />
  {:else if icon}
    {@render icon()}
  {/if}
  {#if children}
    {@render children()}
  {/if}
</button>
