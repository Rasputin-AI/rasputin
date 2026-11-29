<script lang="ts">
	import type { ErrorGroupDetailSchema } from '~core/data-types';
	import { CubeSvg, EyeSvg, RepeatSvg } from '~ui/lib/assets';
	import { formatErrorGroupMetadata } from '../lib';

	interface Props {
		group: ErrorGroupDetailSchema;
	}

	let { group }: Props = $props();

	const fields = $derived(formatErrorGroupMetadata(group));
</script>

<dl class="space-y-5">
	{#each fields as field (field.key)}
		<div class="flex gap-3">
			<span class="mt-0.5 shrink-0 text-foreground-lighter" aria-hidden="true">
				{#if field.key === 'project'}
					<CubeSvg class="size-4" />
				{:else if field.key === 'occurrences'}
					<RepeatSvg class="size-4" />
				{:else}
					<EyeSvg class="size-4" />
				{/if}
			</span>
			<div class="min-w-0 space-y-0.5">
				<dt class="text-xs text-foreground-lighter">{field.label}</dt>
				<dd class="text-sm text-foreground-default">
					{#if field.href}
						<a class="underline underline-offset-2" href={field.href}>{field.value}</a>
					{:else}
						{field.value}
					{/if}
				</dd>
			</div>
		</div>
	{/each}
</dl>
