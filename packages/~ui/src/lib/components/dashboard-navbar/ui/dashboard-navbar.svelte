<script lang="ts">
	import type { Component } from 'svelte';
	import { CheckSvg, LayoutSidebarSvg } from '../../../assets';
	import { Popup } from '../..';
	import { isDashboardNavItemActive } from '../lib/is-dashboard-nav-item-active';

	type DashboardNavItem = {
		icon: Component<{ class?: string }>;
		text: string;
		href: string;
	};

	type Mode = 'collapsed' | 'hover' | 'expanded';

	interface Props {
		items: DashboardNavItem[];
		/** Pathname used to highlight the active item (e.g. `page.url.pathname` in SvelteKit). */
		currentPath?: string;
		class?: string;
	}

	let { items, currentPath = '', class: className = '' }: Props = $props();

	const itemHrefs = $derived(items.map((navItem) => navItem.href));

	const STORAGE_KEY = 'dashboard-nav-mode';
	const MODES: Mode[] = ['collapsed', 'hover', 'expanded'];

	const modeLabels: Record<Mode, string> = {
		collapsed: 'Collapsed',
		expanded: 'Expanded',
		hover: 'Expand on hover',
	};

	let mode = $state<Mode>('hover');
	let popupOpen = $state(false);
	let buttonEl = $state<HTMLButtonElement>();

	function setMode(next: Mode) {
		mode = next;
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// localStorage unavailable, ignore
		}
	}

	$effect(() => {
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored && (MODES as readonly string[]).includes(stored)) {
			mode = stored as Mode;
		}
	});
</script>

<!-- Wrapper reserves layout space. In hover mode only the collapsed width is reserved
     so the expanded panel can overlay sibling content. -->
<div
	class={[
		'relative h-full shrink-0 transition-[width] duration-300 ease-out',
		mode === 'expanded' ? 'w-50' : 'w-12',
		className
	]
		.filter(Boolean)
		.join(' ')}
>
	<aside
		class={[
			'group absolute inset-y-0 left-0 z-30 flex flex-col border-r border-border-default bg-background-surface-100 transition-[width] duration-300 ease-out',
			mode === 'expanded' ? 'w-50' : 'w-12',
			mode === 'hover' ? 'hover:w-50 has-focus-visible:w-50 has-aria-expanded:w-50' : ''
		]
			.filter(Boolean)
			.join(' ')}
	>
		<nav
			class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2 no-scrollbar"
		>
			{#each items as item (item.href)}
				{@const Icon = item.icon}
				{@const isActive = isDashboardNavItemActive(currentPath, item.href, itemHrefs)}
				<a
					href={item.href}
					data-active={isActive}
					aria-current={isActive ? 'page' : undefined}
					class={[
						'flex h-8 w-full items-center overflow-hidden rounded-md text-sm leading-none transition-colors',
						isActive
							? 'bg-background-alternative-200 font-medium text-foreground-default'
							: 'text-foreground-lighter hover:bg-background-overlay-hover hover:text-foreground-default'
					].join(' ')}
				>
					<span class="flex size-8 shrink-0 items-center justify-center">
						<Icon class="size-5" />
					</span>
					<span class="min-w-0 overflow-hidden whitespace-nowrap pr-2">{item.text}</span>
				</a>
			{/each}
		</nav>

		<div class="relative shrink-0 border-t border-border-default p-2">
			<button
				bind:this={buttonEl}
				type="button"
				onclick={() => (popupOpen = !popupOpen)}
				aria-haspopup="menu"
				aria-expanded={popupOpen}
				aria-label="Sidebar mode: {modeLabels[mode]}. Click to change."
				class="flex h-8 w-full items-center overflow-hidden rounded-md text-sm leading-none text-foreground-lighter transition-colors hover:bg-background-overlay-hover hover:text-foreground-default"
			>
				<span class="flex size-8 shrink-0 items-center justify-center">
					<LayoutSidebarSvg class="size-5" />
				</span>
				<span class="min-w-0 overflow-hidden whitespace-nowrap pr-2">
					{modeLabels[mode]}
				</span>
			</button>
		</div>
	</aside>
</div>

<Popup
	open={popupOpen}
	anchor={buttonEl}
	onClose={() => (popupOpen = false)}
	side="top"
	align="start"
	offsetY={-8}
	class="w-48 p-1"
>
	<div role="menu" aria-label="Sidebar control">
		<div class="px-2 py-1.5 text-xs font-medium text-foreground-lighter">Sidebar control</div>
		<div class="flex flex-col gap-1">
			{#each MODES as m (m)}
				<button
					type="button"
					role="menuitemradio"
					aria-checked={mode === m}
					onclick={() => {
						setMode(m);
						popupOpen = false;
					}}
					class={[
						'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
						mode === m
							? 'bg-background-alternative-200 font-medium text-foreground-default'
							: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default'
					].join(' ')}
				>
					<span class="flex-1">{modeLabels[m]}</span>
					{#if mode === m}
						<CheckSvg />
					{/if}
				</button>
			{/each}
		</div>
	</div>
</Popup>
