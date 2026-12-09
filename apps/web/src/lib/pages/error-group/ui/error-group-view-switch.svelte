<script lang="ts">
	import { BugSvg, SearchSparkleSvg } from '~ui/lib/assets';
	import { Tooltip } from '~ui/lib/components';
	import { switchErrorGroupView } from '../lib/switch-error-group-view';

	interface Props {
		detailsHref: string;
		investigation?: { id: string; href: string };
		investigationOpen: boolean;
	}

	let { detailsHref, investigation, investigationOpen }: Props = $props();

	const controlClass =
		'relative flex h-8 w-7 items-center justify-center rounded-lg text-foreground-lighter transition-colors hover:text-foreground-default aria-[current=page]:text-brand-link focus-visible:outline-2 focus-visible:outline-brand-link';
</script>

<nav
	aria-label="Error group view"
	class="relative ml-6 flex shrink-0 flex-col self-center rounded-xl border border-border-default bg-background-surface-100 p-1"
>
	<span
		aria-hidden="true"
		class={[
			'pointer-events-none absolute inset-x-1 top-1 h-8 rounded-lg bg-brand-link/10 transition-transform duration-200 ease-out motion-reduce:transition-none',
			investigationOpen && 'translate-y-full',
		]}
	></span>
	<Tooltip content="Error details">
		<a
			class={controlClass}
			href={detailsHref}
			aria-label="Error details"
			aria-current={!investigationOpen ? 'page' : undefined}
			onclick={(event) => switchErrorGroupView(event, null, !investigationOpen)}
		>
			<BugSvg class="size-4.5" />
		</a>
	</Tooltip>
	{#if investigation}
		{@const { id, href } = investigation}
		<Tooltip content="Investigation">
			<a
				class={controlClass}
				{href}
				aria-label="Investigation"
				aria-current={investigationOpen ? 'page' : undefined}
				onclick={(event) => switchErrorGroupView(event, id, investigationOpen)}
			>
				<SearchSparkleSvg class="size-4.5" />
			</a>
		</Tooltip>
	{:else}
		<Tooltip content="Launch an investigation to open this view">
			<button
				type="button"
				class="{controlClass} cursor-not-allowed opacity-45"
				aria-label="Launch an investigation to open this view"
				aria-disabled="true"
			>
				<SearchSparkleSvg class="size-4.5" />
			</button>
		</Tooltip>
	{/if}
</nav>
