<script lang="ts">
	import { GithubLogo } from '$lib/shared/github';
	import { RASPUTIN_GITHUB_REPO_URL } from '$lib/shared/site';
	import { ROUTES } from '~core/constants';
	import { ArrowUpRightSvg } from '~ui/lib/assets';
	import { LANDING_PAGE_NAVBAR_HEIGHT } from '../lib';
	import LandingPageHeroSampleRun from './landing-page-hero-sample-run.svelte';

	let copy = $state<HTMLElement>();
	let glow = $state(false);
</script>

<section
	style="margin-top: {LANDING_PAGE_NAVBAR_HEIGHT}px"
	class="relative overflow-hidden border-b border-border-default"
>
	<div
		class="hero-glow pointer-events-none absolute inset-x-0 top-0 h-64"
		class:is-on={glow}
		aria-hidden="true"
	></div>
	<div
		class="hero-grid pointer-events-none absolute inset-0 opacity-60"
		aria-hidden="true"
	></div>
	<div
		class="hero-layout relative isolate px-8 pt-[var(--copy-top)] xl:pt-24 sm:px-5 sm:pt-20 sm:pb-16"
	>
		<div bind:this={copy} class="mx-auto max-w-3xl text-center">
			<a
				href={RASPUTIN_GITHUB_REPO_URL}
				target="_blank"
				rel="noopener noreferrer"
				class="mb-7 inline-flex items-center gap-2 rounded-sm border border-border-default bg-background-surface-100 px-2.5 py-1 font-mono text-[11px] text-foreground-light transition-colors hover:text-foreground-default focus-visible:text-foreground-default"
			>
				<GithubLogo class="size-3.5" />
				View on GitHub
			</a>
			<h1 class="text-[56px] leading-[1.1] tracking-[-0.03em] text-balance lg:text-5xl sm:text-[34px]">
				Runtime context for you and your coding agent
			</h1>
			<p
				class="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground-lighter sm:text-[15px]"
			>
				Track performance down to individual functions. Capture real executions without adding logs
				or redeploying, then investigate production issues yourself or with your coding agent.
			</p>
			<div class="mt-9 flex justify-center">
				<a
					class="inline-flex items-center justify-center gap-2 rounded-md border border-border-brand-button bg-brand-button px-6 py-3 text-base font-medium text-white transition-colors hover:border-border-brand-button-hover hover:bg-brand-button-hover"
					href="{ROUTES.web.auth}?mode=sign-up"
				>
					Get started
					<ArrowUpRightSvg />
				</a>
			</div>
		</div>
		<LandingPageHeroSampleRun {copy} bind:glow />
	</div>
</section>

<style>
	/* Lines fall on the center line and on the copy's top edge, so function nodes can sit on them. */
	.hero-grid {
		background-image:
			linear-gradient(to right, var(--color-border-muted) 1px, transparent 1px),
			linear-gradient(to bottom, var(--color-border-muted) 1px, transparent 1px);
		background-size: 64px 64px;
		background-position: calc(50% + 32px) 0;
	}

	.hero-glow {
		opacity: 0;
		background: radial-gradient(60% 100% at 50% 0%, rgb(153 41 63 / 0.14), transparent 70%);
		transition: opacity 560ms ease;
	}

	.hero-glow.is-on {
		opacity: 1;
	}

	.hero-layout {
		--copy-top: 128px;
		/* Whole 64px rows, so the section border sits on the last grid line. */
		min-height: max(768px, round(down, 80dvh, 64px));
	}

	@media (min-height: 1000px) {
		.hero-layout {
			--copy-top: 192px;
			min-height: clamp(832px, round(down, 80dvh, 64px), 896px);
		}
	}

	/* The compact hero grows with its content, so its nodes are placed from the bottom edge. */
	@media (width < 80rem) {
		.hero-layout {
			min-height: 0;
		}
		.hero-glow {
			opacity: 1;
			transition: none;
		}
		.hero-grid {
			background-position: calc(50% + 32px) 100%;
		}
	}

	/* Phones run the grid surge; keep the glow off until that wave finishes. */
	@media (width < 40rem) {
		.hero-glow {
			opacity: 0;
			transition: opacity 560ms ease;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-glow {
			opacity: 1;
			transition: none;
		}
	}
</style>
