<script lang="ts">
	import { page } from '$app/state';
	import { DOCS_AREA_OPTIONS, getDocsAreaFromPath } from '../lib/docs-platform';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();

	const pathname = $derived(page.url.pathname);
	const currentArea = $derived(getDocsAreaFromPath(pathname));
</script>

<nav
	aria-label="Documentation sections"
	class={['flex items-center gap-5 sm:hidden', className]}
>
	{#each DOCS_AREA_OPTIONS as area (area.id)}
		{@const isActive = currentArea === area.id}
		<a
			href={area.href}
			aria-current={pathname === area.href ? 'page' : undefined}
			class={[
				'text-sm transition-colors',
				isActive
					? 'font-medium text-foreground-default'
					: 'text-foreground-light hover:text-foreground-default',
			]}
		>
			{area.label}
		</a>
	{/each}
</nav>
