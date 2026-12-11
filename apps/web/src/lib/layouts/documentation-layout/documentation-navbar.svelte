<script lang="ts">
	import { page } from '$app/state';
	import { getDocsSidebarPlatform } from '$lib/pages/docs/lib/docs-sidebar-platform.svelte';
	import DocsPlatformSwitcher from '$lib/pages/docs/ui/docs-platform-switcher.svelte';
	import { publicPagePathname } from '$lib/shared/seo/markdown-alias-path';
	import { getDocumentationNavbarSections } from './documentation-navbar-sections';

	interface Props {
		class?: string;
		onNavigate?: () => void;
	}

	let { class: className = '', onNavigate }: Props = $props();

	const currentPath = $derived(publicPagePathname(page.url.pathname));
	const platform = $derived(getDocsSidebarPlatform(currentPath));
	const sections = $derived(getDocumentationNavbarSections(currentPath, platform));
</script>

<nav
	aria-label="Documentation pages"
	class={[
		'flex min-w-64 shrink-0 flex-col overflow-y-auto border-r border-border-default px-4 py-6',
		className,
	]}
>
	{#if platform}
		<DocsPlatformSwitcher class="mb-6" />
	{/if}
	{#each sections as section, sectionIndex (section.id)}
		{@const SectionIcon = section.icon}

		<section class={['flex flex-col', sectionIndex > 0 && 'mt-8']}>
			<div class="mb-2 flex items-center gap-2 text-foreground-default">
				<span class="flex size-4 shrink-0 items-center justify-center text-foreground-light">
					<SectionIcon class="size-4" />
				</span>
				<h3 class="text-sm font-semibold tracking-card">{section.label}</h3>
			</div>

			<ul class="m-0 ml-2 list-none border-l border-border-default p-0">
				{#each section.children as item (item.href)}
					{@const isActive = currentPath === item.href}
					<li class="m-0">
						<a
							href={item.href}
							onclick={() => onNavigate?.()}
							aria-current={isActive ? 'page' : undefined}
							class={[
								'relative block py-1.5 pl-4 text-sm leading-snug transition-colors',
								isActive
									? 'font-semibold text-foreground-default'
									: 'text-foreground-lighter hover:text-foreground-default',
							]}
						>
							{#if isActive}
								<span
									class="absolute top-1 bottom-1 -left-px w-0.5 rounded-full bg-brand-400"
									aria-hidden="true"
								></span>
							{/if}
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</nav>
