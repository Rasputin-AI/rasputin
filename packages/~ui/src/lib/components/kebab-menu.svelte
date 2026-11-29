<script lang="ts">
	import type { Component } from 'svelte';
	import { DotsVerticalSvg } from '../assets';
	import Popup from './popup.svelte';

	export type KebabMenuAction = {
		id?: string;
		icon?: Component;
		label: string;
		class?: string;
		onClick: () => void;
		disabled?: boolean;
		destructive?: boolean;
	};

	type Props = {
		actions: KebabMenuAction[];
		ariaLabel?: string;
		disabled?: boolean;
		align?: 'start' | 'end';
		side?: 'top' | 'bottom';
		class?: string;
	};

	let {
		actions,
		ariaLabel = 'Open menu',
		disabled = false,
		align = 'end',
		side = 'bottom',
		class: className = '',
	}: Props = $props();

	let open = $state(false);
	let anchorEl = $state<HTMLButtonElement>();

	function handleAction(action: KebabMenuAction) {
		if (action.disabled) return;

		open = false;
		action.onClick();
	}
</script>

<div class={className}>
	<button
		bind:this={anchorEl}
		type="button"
		{disabled}
		onclick={(event) => {
			event.preventDefault();
			event.stopPropagation();
			open = !open;
		}}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label={ariaLabel}
		class={[
			'inline-flex cursor-pointer items-center justify-center rounded-md p-1.5 text-foreground-lighter transition-colors',
			'hover:bg-background-overlay-hover hover:text-foreground-default',
			'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50'
		].join(' ')}
	>
		<DotsVerticalSvg />
	</button>
</div>

<Popup
	{open}
	anchor={anchorEl}
	onClose={() => (open = false)}
	{align}
	{side}
	class="p-1"
>
	<div role="menu" aria-label={ariaLabel} class="flex flex-col gap-0.5">
		{#each actions as action, index (action.id ?? `${action.label}-${index}`)}
			{@const Icon = action.icon}
			<button
				type="button"
				role="menuitem"
				disabled={action.disabled}
				onclick={(event) => {
					event.preventDefault();
					event.stopPropagation();
					handleAction(action);
				}}
				class={[
					action.class,
					action.icon && 'gap-1.5',
					'flex w-full items-center rounded-md px-2 py-1.5 text-left text-xs transition-colors',
					action.destructive
						? 'text-error hover:bg-background-overlay-hover'
						: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default',
					'disabled:cursor-not-allowed disabled:opacity-50'
				].join(' ')}
			>
				{#if Icon}
					<Icon class="w-[1.1em] h-[1.1em]" />
				{/if}
				{action.label}
			</button>
		{/each}
	</div>
</Popup>
