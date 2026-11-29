<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	type Props = {
		motion: Attachment<HTMLCanvasElement>;
		children: Snippet;
	};

	let { motion, children }: Props = $props();
</script>

<div class="stage">
	<div class="grid" aria-hidden="true"></div>
	<canvas {@attach motion} class="canvas" aria-hidden="true"></canvas>
	<div class="overlay">
		{@render children()}
	</div>
</div>

<style>
	.stage {
		position: relative;
		isolation: isolate;
		height: 22rem;
		overflow: hidden;
		background: transparent;
	}

	.grid {
		position: absolute;
		inset: 0;
		background-image:
			linear-gradient(
				to right,
				color-mix(in srgb, var(--color-foreground-muted) 22%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--color-foreground-muted) 22%, transparent) 1px,
				transparent 1px
			);
		background-size: 32px 32px;
		background-position: center;
		mask-image: linear-gradient(to bottom, #000 0%, #000 46%, transparent 100%);
		pointer-events: none;
	}

	.canvas {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
		visibility: hidden;
	}

	.overlay {
		position: relative;
		z-index: 1;
		display: flex;
		height: 100%;
		min-width: 0;
		padding: 1.5rem;
	}
</style>
