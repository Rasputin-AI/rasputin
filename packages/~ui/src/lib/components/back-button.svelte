<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { ChevronLeftSvg } from '../assets';

	interface Props extends Omit<HTMLAnchorAttributes, 'class' | 'href'> {
		href: string;
		label?: string;
		class?: string;
	}

	let { href, label = 'Back', class: className = '', ...restProps }: Props = $props();
</script>

<a
	{href}
	class={[
		'inline-flex w-fit items-center gap-1 text-sm text-foreground-lighter transition-colors hover:text-foreground-default',
		className
	]
		.filter(Boolean)
		.join(' ')}
	{...restProps}
>
	<ChevronLeftSvg />
	<span>{label}</span>
</a>
