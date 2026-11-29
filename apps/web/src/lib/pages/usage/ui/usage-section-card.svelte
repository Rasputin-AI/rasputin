<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		description?: string;
		icon: Snippet;
		headerAction?: Snippet;
		showHeaderAction?: boolean;
		children: Snippet;
	}

	let {
		title,
		description,
		icon,
		headerAction,
		showHeaderAction = true,
		children,
	}: Props = $props();
</script>

<section class="overflow-hidden rounded-md border border-border-default bg-background-surface-100">
	<div class="flex items-start gap-3 border-b border-border-default px-4 py-3.5">
		<div
			class="flex size-9 shrink-0 items-center justify-center rounded-md border border-border-default bg-background-default text-foreground-light"
		>
			{@render icon()}
		</div>
		<div class="min-w-0 flex-1 pt-0.5">
			<h2 class="text-base font-medium text-foreground-default">{title}</h2>
			{#if description}
				<p class="mt-0.5 text-sm text-foreground-light">{description}</p>
			{/if}
		</div>
		{#if headerAction && showHeaderAction}
			<div class="shrink-0 pt-0.5">
				{@render headerAction()}
			</div>
		{/if}
	</div>
	<div class="flex flex-col gap-3 px-4 py-4">
		{@render children()}
	</div>
</section>