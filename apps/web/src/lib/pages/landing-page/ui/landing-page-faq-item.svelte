<script lang="ts">
	import { ChevronRightSvg } from '~ui/lib/assets';

	type Props = {
		question: string;
		answer: string;
		link?: {
			href: string;
			label: string;
		};
	};

	let { question, answer, link }: Props = $props();

	let open = $state(false);
	const id = $props.id();
</script>

<div class="py-5">
	<button
		type="button"
		id="{id}-question"
		class="flex w-full cursor-pointer items-center justify-between gap-4 text-left text-base font-medium text-foreground-default"
		aria-expanded={open}
		aria-controls="{id}-answer"
		onclick={() => (open = !open)}
	>
		{question}
		<ChevronRightSvg
			class="size-4 shrink-0 text-foreground-lighter motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out {open
				? 'rotate-90'
				: ''}"
		/>
	</button>

	<div
		id="{id}-answer"
		role="region"
		aria-labelledby="{id}-question"
		inert={!open}
		class={[
			'grid motion-safe:transition-[grid-template-rows] motion-safe:duration-200 motion-safe:ease-out',
			open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
		]}
	>
		<div class="overflow-hidden">
			<p class="mt-3 max-w-2xl text-[15px] leading-relaxed text-foreground-light">
				{answer}
				{#if link}
					<a href={link.href} class="font-medium hover:underline">{link.label}</a>
				{/if}
			</p>
		</div>
	</div>
</div>
