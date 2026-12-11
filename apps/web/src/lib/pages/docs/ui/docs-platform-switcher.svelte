<script lang="ts">
	import { page } from '$app/state';
	import { CheckSvg, ChevronDownSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';
	import { getDocsPage } from '../lib/docs-page-catalog';
	import { DOCS_PLATFORM_OPTIONS, getDocsPath } from '../lib/docs-platform';
	import {
		getDocsSidebarPlatform,
		rememberDocsPlatform,
	} from '../lib/docs-sidebar-platform.svelte';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();

	let open = $state(false);
	let anchorEl = $state<HTMLDivElement>();

	const platform = $derived(getDocsSidebarPlatform(page.url.pathname));
	const role = $derived(getDocsPage(page.url.pathname)?.role ?? 'installation');
	const selected = $derived(DOCS_PLATFORM_OPTIONS.find((option) => option.id === platform));
</script>

{#if selected}
	<div bind:this={anchorEl} class={className}>
		<button
			type="button"
			onclick={() => (open = !open)}
			aria-haspopup="listbox"
			aria-expanded={open}
			aria-label="Switch documentation platform"
			class="flex w-full items-center gap-2 rounded-md border border-border-default bg-background-control px-2.5 py-1.5 text-left text-sm transition-colors hover:border-border-strong"
		>
			<img src={selected.logoSrc} alt="" class="size-5 object-contain" draggable="false" />
			<span class="min-w-0 flex-1 truncate text-foreground-default">{selected.label}</span>
			<ChevronDownSvg class="size-4 shrink-0 text-foreground-lighter" />
		</button>
	</div>

	<Popup
		open={open && !!anchorEl}
		anchor={anchorEl}
		onClose={() => (open = false)}
		align="start"
		side="bottom"
		class="p-1"
	>
		<div role="listbox" aria-label="Documentation platform">
			<div class="flex min-w-52 flex-col gap-0.5">
				{#each DOCS_PLATFORM_OPTIONS as option (option.id)}
					{@const selectedPlatform = option.id === platform}
					<a
						href={getDocsPath(option.id, role)}
						role="option"
						aria-selected={selectedPlatform}
						onclick={() => {
							rememberDocsPlatform(option.id);
							open = false;
						}}
						class={[
							'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
							selectedPlatform
								? 'bg-background-alternative-200 font-medium text-foreground-default'
								: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default',
						]}
					>
						<img src={option.logoSrc} alt="" class="size-5 object-contain" draggable="false" />
						<span class="flex-1">{option.label}</span>
						{#if selectedPlatform}
							<CheckSvg class="size-4 shrink-0" />
						{/if}
					</a>
				{/each}
			</div>
		</div>
	</Popup>
{/if}
