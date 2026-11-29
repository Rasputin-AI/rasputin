<script lang="ts">
	import { attachDebuggingMotion } from '../lib/landing-page-debugging-agent-motion';
	import {
		type HuntBug,
		type HuntShard,
		settledHunt,
	} from '../lib/landing-page-debugging-agent-path';
	import LandingPageFeatureVisualStage from './landing-page-feature-visual-stage.svelte';

	// Desktop card size, so the server-rendered frame matches the common layout before measuring.
	const initial = settledHunt(532, 352);

	let mascotX = $state(initial.mascot.x);
	let mascotY = $state(initial.mascot.y);
	let bugs = $state.raw<HuntBug[]>(initial.bugs);
	let shards = $state.raw<HuntShard[]>([]);

	const motion = attachDebuggingMotion((view) => {
		mascotX = view.mascot.x;
		mascotY = view.mascot.y;
		bugs = view.bugs;
		shards = view.shards;
	});
</script>

<LandingPageFeatureVisualStage {motion}>
	<div class="absolute inset-0">
		{#each bugs as bug (bug.id)}
			<span
				class="absolute grid size-3.5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[3px] border border-border-brand bg-background-surface-100"
				style:left="{bug.x}px"
				style:top="{bug.y}px"
				style:opacity={bug.opacity}
			>
				<span class="size-1 rounded-[1px] bg-border-brand"></span>
			</span>
		{/each}

		<img
			draggable="false"
			src="/logos/rasputin-logo-transparent-bg-v1.png"
			alt=""
			class="absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 select-none"
			style:left="{mascotX}px"
			style:top="{mascotY}px"
		/>

		{#each shards as shard (shard.id)}
			<span
				class="absolute z-10 -translate-x-1/2 -translate-y-1/2 bg-border-brand"
				style:left="{shard.x}px"
				style:top="{shard.y}px"
				style:width="{shard.size}px"
				style:height="{shard.size}px"
				style:opacity={shard.opacity}
			></span>
		{/each}
	</div>
</LandingPageFeatureVisualStage>
