<script lang="ts">
	import { ROUTES } from '~core/constants';
	import { ArrowUpRightSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
</script>

<section class="relative overflow-hidden">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--color-border-muted)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border-muted)_1px,transparent_1px)] bg-size-[64px_64px] opacity-60"
	></div>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute -bottom-36 -right-28 mask-[radial-gradient(ellipse_75%_75%_at_65%_65%,black_15%,transparent_72%)] sm:-bottom-24 sm:-right-20"
	>
		<img
			draggable="false"
			src="/logos/rasputin-logo-transparent-bg-v1.png"
			alt="Rasputin"
			class="h-[min(68vw,480px)] w-[min(68vw,480px)] -rotate-22 opacity-[0.17] select-none sm:h-[min(80vw,480px)] sm:w-[min(80vw,480px)]"
		/>
	</div>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[radial-gradient(60%_100%_at_50%_100%,hsl(348_58%_38%/0.14),transparent_70%)]"
	></div>

	<div class="relative px-8 py-28 sm:px-5 sm:py-20">
		<div class="mx-auto max-w-3xl text-center">
			<h2 class="text-[42px] leading-[1.1] tracking-[-0.03em] text-balance lg:text-5xl sm:text-[34px] xs:text-[28px]">
				See how your code behaves in production
			</h2>

			<p class="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground-lighter sm:text-[15px]">
				Install the SDK and deploy as usual. See where requests and jobs spend their time, and record a real execution when you need more detail.
			</p>

			<div class="mt-8 flex justify-center">
				<a class="contents" href="{ROUTES.web.auth}?mode=sign-up">
					<Button primary class="px-6 py-3 text-base">
						Get started
						<ArrowUpRightSvg />
					</Button>
				</a>
			</div>
		</div>
	</div>
</section>
