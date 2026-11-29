<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ChevronRightSvg } from '~ui/lib/assets';

	interface Props {
		title: string;
		children: Snippet;
	}

	let { title, children }: Props = $props();

	let open = $state(false);

	const id = $props.id();
</script>

<div>
	<button
		type="button"
		id="{id}-trigger"
		class="flex w-full cursor-pointer items-center gap-2 py-2 text-left text-base font-medium text-foreground-default"
		aria-expanded={open}
		aria-controls="{id}-panel"
		onclick={() => (open = !open)}
	>
		<ChevronRightSvg
			class={[
				'size-4 shrink-0 text-foreground-lighter motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out',
				open && 'rotate-90',
			]}
		/>
		{title}
	</button>
	<div
		id="{id}-panel"
		role="region"
		aria-labelledby="{id}-trigger"
		inert={!open}
		class={[
			'grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 motion-safe:ease-out',
			open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
		]}
	>
		<div class="overflow-hidden">
			<div class="pt-1 pb-4">
				{@render children()}
			</div>
		</div>
	</div>
</div>
