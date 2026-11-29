<script lang="ts">
	import type { Snippet } from 'svelte';
	import { ROUTES } from '~core/constants';
	import { Wrapper } from '~ui/lib/components';

	interface Props {
		stepKey: string;
		wide?: boolean;
		children: Snippet;
	}

	let { stepKey, wide = false, children }: Props = $props();

	let frame = $state<HTMLDivElement>();
	let onboardingContainer = $state<HTMLDivElement>();
	let previousFrame: HTMLDivElement | null = null;
	let previousStepKey: string | null = null;

	const animateStep = () => {
		if (!frame || !onboardingContainer || !previousFrame) return;

		onboardingContainer.querySelector('.onboarding-frame-exiting')?.remove();
		frame.classList.remove('onboarding-frame-entering');

		const exitingFrame = previousFrame;
		onboardingContainer.prepend(exitingFrame);
		exitingFrame.classList.add('onboarding-frame-exiting', 'onboarding-frame-center-to-left');

		onboardingContainer.style.height = `${exitingFrame.clientHeight}px`;

		requestAnimationFrame(() => {
			if (!frame || !onboardingContainer) return;

			frame.classList.add('onboarding-frame-entering');
			onboardingContainer.style.height = `${frame.clientHeight}px`;
		});

		setTimeout(() => {
			exitingFrame.remove();
			frame?.classList.remove('onboarding-frame-entering');
			if (onboardingContainer) onboardingContainer.style.height = '';
		}, 220);
	};

	$effect.pre(() => {
		if (!frame || !previousStepKey || stepKey === previousStepKey) return;
		const clone = frame.cloneNode(true);
		if (clone instanceof HTMLDivElement) previousFrame = clone;
	});

	$effect(() => {
		if (!previousStepKey) {
			previousStepKey = stepKey;
			return;
		}

		if (stepKey === previousStepKey) return;

		animateStep();
		previousStepKey = stepKey;
	});
</script>

<a class="contents" href={ROUTES.web.root}>
	<img
		draggable="false"
		src="/logos/rasputin-logo-transparent-bg-v1.png"
		alt="Rasputin"
		class="select-none fixed left-6 top-6 w-8 h-8"
		style="transform: rotate(-7deg);"
	/>
</a>

<Wrapper fullscreen centered>
	<div bind:this={onboardingContainer} class={['onboarding-container', wide && 'onboarding-container-wide']}>
		<div bind:this={frame} class="onboarding-frame">
			{@render children()}
		</div>
	</div>
</Wrapper>

<style>
	.onboarding-container {
		position: relative;
		width: 100%;
		max-width: 36rem;
		overflow: hidden;
		transition: height 0.2s ease;
	}

	.onboarding-container-wide {
		max-width: 48rem;
	}

	.onboarding-frame {
		width: 100%;
	}

	:global(.onboarding-frame-exiting) {
		position: absolute;
		inset: 0;
		width: 100%;
		pointer-events: none;
	}

	:global(.onboarding-frame-center-to-left) {
		animation: onboarding-center-to-left 0.2s forwards;
	}

	:global(.onboarding-frame-entering) {
		animation: onboarding-right-to-center 0.2s forwards;
	}

	@keyframes onboarding-center-to-left {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(-110%);
		}
	}

	@keyframes onboarding-right-to-center {
		from {
			transform: translateX(110%);
		}
		to {
			transform: translateX(0);
		}
	}
</style>
