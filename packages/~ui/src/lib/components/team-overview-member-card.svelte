<script lang="ts">
	interface Props {
		name: string;
		email: string;
		roleLabel: string;
	}

	let { name, email, roleLabel }: Props = $props();

	const initials = $derived(
		name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase() ?? '')
			.join(''),
	);
</script>

<div
	class="flex items-center gap-3 rounded-lg border border-border-default bg-background-surface-100 px-3 py-3"
>
	<div
		class="flex size-9 shrink-0 items-center justify-center rounded-full bg-background-alternative-200 text-xs font-medium text-foreground-lighter"
		aria-hidden="true"
	>
		{initials}
	</div>

	<div class="min-w-0 flex-1">
		<div class="flex min-w-0 flex-wrap items-center gap-2">
			<p class="truncate text-sm font-medium text-foreground-default">{name}</p>
			<span
				class="inline-flex shrink-0 rounded-full bg-background-alternative-200 px-2 py-0.5 text-[11px] font-medium text-foreground-light"
			>
				{roleLabel}
			</span>
		</div>
		<p class="mt-1 truncate text-xs text-foreground-lighter">{email}</p>
	</div>
</div>
