<script lang="ts">
	import type { RepoScanPage } from '~core/data-types';

	interface Props {
		scan: RepoScanPage;
	}

	let { scan }: Props = $props();
</script>

<header class="scan-header border-b border-border-default">
	<div class="mx-auto w-full max-w-5xl px-8 pt-28 pb-10 sm:px-5 sm:pt-10 sm:pb-8">
		<div class="flex items-center gap-4">
			{#if scan.logo_url}
				<img
					src={scan.logo_url}
					alt=""
					class="size-16 shrink-0 rounded-2xl border border-border-default bg-white object-contain sm:size-12"
				/>
			{/if}
			<h1 class="text-5xl font-medium tracking-tight text-foreground-default sm:text-3xl">
				{scan.name}
			</h1>
		</div>

		<p class="mt-5 max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
			How much of {scan.name} Rasputin can record when something breaks in production.
		</p>
	</div>
</header>

<style>
	/* A soft brand glow over a faint grid that fades out toward the apps below. */
	.scan-header {
		position: relative;
		isolation: isolate;
	}

	.scan-header::before,
	.scan-header::after {
		position: absolute;
		inset: 0;
		z-index: -1;
		content: '';
		pointer-events: none;
	}

	.scan-header::before {
		background-image:
			linear-gradient(var(--color-border-default) 1px, transparent 1px),
			linear-gradient(90deg, var(--color-border-default) 1px, transparent 1px);
		background-size: 40px 40px;
		mask-image: radial-gradient(70% 90% at 50% 0%, black, transparent);
		opacity: 0.6;
	}

	.scan-header::after {
		background: radial-gradient(
			55% 80% at 20% 0%,
			color-mix(in srgb, var(--color-brand-button) 28%, transparent),
			transparent
		);
	}
</style>
