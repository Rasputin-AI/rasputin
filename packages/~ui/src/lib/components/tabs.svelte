<script lang="ts" generics="T extends string">
	import type { Component } from 'svelte';
	import Tooltip from './tooltip.svelte';

	type TabOption<T extends string = string> = {
		value: T;
		label: string;
		icon?: Component;
		tooltip?: string;
	};

	type TabVariant = 'segmented' | 'underline' | 'pills';

	type Props = {
		value: T;
		tabs: TabOption<T>[];
		onChange: (value: T) => void;
		variant?: TabVariant;
		ariaLabel?: string;
		class?: string;
	};

	let {
		value,
		tabs,
		onChange,
		variant = 'segmented',
		ariaLabel = 'Tabs',
		class: className = '',
	}: Props = $props();

	const containerClass = $derived(
		variant === 'underline'
			? 'border-b border-border-default'
			: variant === 'pills'
				? ''
				: 'inline-flex gap-[2px] rounded-md border border-border-default bg-background-default p-[3px]',
	);

	const listClass = $derived(
		variant === 'underline'
			? 'flex gap-6'
			: variant === 'pills'
				? 'flex flex-wrap gap-1'
				: 'contents',
	);

	const tabClass = (tab: TabOption<T>) => {
		const active = value === tab.value;
		const hasIcon = Boolean(tab.icon);

		if (variant === 'pills') {
			return [
				'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
				active
					? 'border-border-default bg-background-surface-100 text-foreground-default'
					: 'border-transparent text-foreground-lighter hover:text-foreground-default',
			].join(' ');
		}

		if (variant === 'underline') {
			return [
				'inline-flex items-center gap-1.5 -mb-px border-b-2 py-3 text-sm font-medium transition-colors',
				hasIcon ? 'px-2' : 'px-1',
				active
					? 'border-foreground-default text-foreground-default'
					: 'border-transparent text-foreground-lighter hover:text-foreground-light',
			].join(' ');
		}

		return [
			'inline-flex cursor-pointer items-center gap-1.5 rounded border px-2 py-1 text-xs leading-tight text-foreground-default',
			active
				? 'border-border-strong bg-background-surface-200'
				: 'border-transparent hover:bg-background-surface-100',
			'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-border-brand',
		].join(' ');
	};
</script>

<div
	class={[containerClass, className].filter(Boolean).join(' ')}
	role="tablist"
	aria-label={ariaLabel}
>
	<div class={listClass}>
		{#each tabs as tab (tab.value)}
			{@const Icon = tab.icon}
			<button
				type="button"
				role="tab"
				aria-selected={value === tab.value}
				class={tabClass(tab)}
				onclick={() => onChange(tab.value)}
			>
				{#if Icon}
					<Icon class="size-[1.1em]" />
				{/if}
				{tab.label}
				{#if tab.tooltip}
					<Tooltip content={tab.tooltip} />
				{/if}
			</button>
		{/each}
	</div>
</div>
