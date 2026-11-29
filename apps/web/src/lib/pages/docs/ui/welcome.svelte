<script lang="ts">
	import type { Component } from 'svelte';
	import { ROUTES } from '~core/constants';
	import { ArrowUpRightSvg, CodeSvg, CubeSvg, PlugConnectedSvg } from '~ui/lib/assets';

	const destinations: {
		href: string;
		title: string;
		description: string;
		icon: Component<{ class?: string }>;
	}[] = [
		{
			href: ROUTES.web.documentation.sdks.root,
			title: 'SDKs',
			description: 'Install the SDK and understand production at the function level.',
			icon: CodeSvg,
		},
		{
			href: ROUTES.web.documentation.mcp,
			title: 'MCP',
			description: 'Point your agent at our MCP server.',
			icon: PlugConnectedSvg,
		},
		{
			href: ROUTES.web.documentation.selfHost,
			title: 'Self-hosting',
			description: 'Run Rasputin on a Linux server you control.',
			icon: CubeSvg,
		},
	];
</script>

<div class="relative h-full overflow-hidden">
	<div aria-hidden="true" class="grid-lines pointer-events-none absolute inset-0 opacity-60"></div>
	<div
		aria-hidden="true"
		class="peeking-logo pointer-events-none absolute -bottom-36 -left-28 sm:-bottom-24 sm:-left-20"
	>
		<img
			draggable="false"
			src="/logos/rasputin-logo-transparent-bg-v1.png"
			alt=""
			class="h-[min(68vw,480px)] w-[min(68vw,480px)] rotate-22 opacity-[0.17] select-none sm:h-[min(80vw,480px)] sm:w-[min(80vw,480px)]"
		/>
	</div>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,hsl(348_58%_38%/0.14),transparent_70%)]"
	></div>

	<div class="relative flex h-full flex-col items-center justify-center px-8 sm:px-5">
		<header class="mb-10 max-w-2xl text-center">
			<img
				draggable="false"
				src="/logos/rasputin-logo-transparent-bg-v1.png"
				alt=""
				aria-hidden="true"
				class="mx-auto mb-6 h-14 w-14 select-none sm:mb-5 sm:h-12 sm:w-12"
			/>
			<h1
				class="text-[42px] leading-[1.1] tracking-[-0.03em] text-balance sm:text-[28px]"
			>
				Get started with Rasputin
			</h1>
			<p class="mt-4 text-base leading-relaxed text-foreground-lighter sm:text-[15px]">
				Everything you and your agent need to understand and fix production issues.
			</p>
		</header>

		<nav aria-label="Documentation" class="mb-6 flex w-full max-w-5xl gap-5 sm:flex-col">
			{#each destinations as destination (destination.href)}
				{@const Icon = destination.icon}
				<a
					href={destination.href}
					class="group flex flex-1 flex-col rounded-xl border border-border-default bg-background-default px-6 py-6 transition-colors hover:border-border-strong hover:bg-background-surface-100"
				>
					<span
						class="mb-5 flex size-10 items-center justify-center rounded-md border border-border-default bg-background-surface-100 text-foreground-default"
					>
						<Icon class="size-5" />
					</span>
					<span class="mb-2 flex items-center justify-between gap-2 text-lg font-medium tracking-[-0.02em]">
						{destination.title}
						<ArrowUpRightSvg
							class="size-4 text-foreground-lighter transition-colors group-hover:text-foreground-default"
						/>
					</span>
					<span class="text-sm leading-relaxed text-foreground-light">{destination.description}</span>
				</a>
			{/each}
		</nav>
	</div>
</div>

<style>
	.grid-lines {
		background-image:
			linear-gradient(to right, var(--color-border-muted) 1px, transparent 1px),
			linear-gradient(to bottom, var(--color-border-muted) 1px, transparent 1px);
		background-size: 64px 64px;
	}

	.peeking-logo {
		mask-image: radial-gradient(ellipse 75% 75% at 35% 65%, black 15%, transparent 72%);
	}
</style>
