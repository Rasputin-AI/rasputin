<script lang="ts">
	import type { Snippet } from 'svelte';
	import { getNameInitials } from '~utils/string';

	interface Props {
		name: string;
		description?: string | null;
		logoUrl?: string | null;
		logo?: Snippet;
		action?: Snippet;
		children?: Snippet;
		class?: string;
	}

	let {
		name,
		description,
		logoUrl,
		logo,
		action,
		children,
		class: className = '',
	}: Props = $props();

	let logoFailed = $state(false);

	const showLogo = $derived(Boolean(logoUrl) && !logoFailed);
</script>

<div
	class={[
		'flex h-full min-w-0 flex-col gap-4 rounded-md border border-border-default bg-background-surface-100 px-4 py-3',
		className,
	]}
>
	<div class="flex min-w-0 items-center gap-3">
		<div
			class="flex size-10 shrink-0 items-center justify-center rounded-md bg-background-alternative"
		>
			{#if logo}
				{@render logo()}
			{:else if showLogo && logoUrl}
				<img
					src={logoUrl}
					alt=""
					class="size-6 object-contain"
					onerror={() => (logoFailed = true)}
				/>
			{:else}
				<span class="text-xs font-medium text-foreground-lighter">{getNameInitials(name)}</span>
			{/if}
		</div>

		<div class="min-w-0 flex-1">
			<p class="truncate text-sm font-medium text-foreground-default">{name}</p>
			{#if description}
				<p class="truncate text-xs text-foreground-lighter">{description}</p>
			{/if}
		</div>

		{#if action}
			{@render action()}
		{/if}
	</div>

	{#if children}
		{@render children()}
	{/if}
</div>
