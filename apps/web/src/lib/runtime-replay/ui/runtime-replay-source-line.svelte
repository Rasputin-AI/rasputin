<script lang="ts">
	interface Props {
		lineNo: number;
		html: string;
		selected: boolean;
		isThrow: boolean;
		marked: boolean;
		onSelectLine: (line: number) => void;
		scrollSelected: ((element: HTMLElement) => void) | null;
	}

	let { lineNo, html, selected, isThrow, marked, onSelectLine, scrollSelected }: Props = $props();
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class={[
		'relative flex w-full items-center pr-3',
		selected && 'bg-pill-info-bg',
		!selected && 'hover:bg-background-surface-100',
	]}
	onclick={() => onSelectLine(lineNo)}
	{@attach selected && scrollSelected}
>
	<span
		class={[
			'absolute inset-y-0 left-0 w-0.5',
			isThrow ? 'bg-pill-error-fg' : selected ? 'bg-pill-info-fg' : 'bg-transparent',
		]}
		aria-hidden="true"
	></span>
	<span
		class={[
			'w-12 shrink-0 select-none pr-3 text-right tabular-nums',
			isThrow && 'text-pill-error-fg',
			selected && !isThrow && 'text-foreground-light',
			!selected && !isThrow && 'text-foreground-lighter',
		]}
		aria-hidden="true"
	>
		{lineNo}
	</span>
	<code class="hljs min-w-0 flex-1 whitespace-pre bg-transparent p-0">
		<!-- Highlighted by highlight.js; language from the file path. -->
		{@html html.length > 0 ? html : ' '}
	</code>
	{#if marked}
		<span
			class="ml-auto size-2 shrink-0 rounded-full bg-pill-error-fg"
			title="Throw site"
			aria-hidden="true"
		></span>
	{/if}
</div>
