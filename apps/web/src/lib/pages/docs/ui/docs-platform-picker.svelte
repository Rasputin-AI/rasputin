<script lang="ts">
	import { DOCS_PLATFORM_OPTIONS, getDocsPath } from '../lib/docs-platform';
</script>

<div class="mt-4 flex flex-wrap gap-3">
	{#each DOCS_PLATFORM_OPTIONS as option (option.id)}
		<a
			href={getDocsPath(option.id, 'installation')}
			class="flex h-24 w-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-border-default bg-background-surface-100 transition-colors hover:border-border-strong"
		>
			<img src={option.logoSrc} alt="" class="size-9 object-contain" draggable="false" />
			<span class="text-center text-xs font-medium text-foreground-light">
				{option.label}
			</span>
		</a>
	{/each}
</div>
