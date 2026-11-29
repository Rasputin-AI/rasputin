<script lang="ts">
	import { selectedEnvironment } from '$lib/shared/stores';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { CheckSvg, DirectionSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';
	import {
		ENVIRONMENT_SWITCHER_LABEL,
		ENVIRONMENT_SWITCHER_OPTIONS,
		environmentPillClass,
	} from './lib/environment-switcher-options';

	let open = $state(false);
	let buttonEl = $state<HTMLButtonElement>();

	const activeLabel = $derived(ENVIRONMENT_SWITCHER_LABEL[$selectedEnvironment]);

	const switchEnvironment = (environment: Environment) => {
		open = false;
		if (environment === $selectedEnvironment) return;
		selectedEnvironment.set(environment);
	};
</script>

{#snippet environmentPill(environment: Environment, label: string)}
	<span class={environmentPillClass(environment)}>{label}</span>
{/snippet}

<div class="flex items-center">
	<span class="flex h-8 items-center p-1">
		{@render environmentPill($selectedEnvironment, activeLabel)}
	</span>
	<button
		bind:this={buttonEl}
		type="button"
		onclick={() => (open = !open)}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label="Switch environment"
		class="flex h-8 shrink-0 cursor-pointer items-center rounded-sm p-1 transition-colors hover:bg-background-overlay-hover"
	>
		<DirectionSvg class="size-5 shrink-0 text-foreground-lighter" />
	</button>
</div>

<Popup
	{open}
	anchor={buttonEl}
	onClose={() => (open = false)}
	side="bottom"
	align="start"
	class="w-44 p-1"
>
	<div role="menu" aria-label="Environments">
		<div class="flex flex-col gap-0.5">
			{#each ENVIRONMENT_SWITCHER_OPTIONS as environment (environment)}
				<button
					type="button"
					role="menuitemradio"
					aria-checked={environment === $selectedEnvironment}
					onclick={() => switchEnvironment(environment)}
					class={[
						'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors',
						environment === $selectedEnvironment
							? 'bg-background-alternative-200'
							: 'hover:bg-background-overlay-hover',
					]}
				>
					{@render environmentPill(environment, ENVIRONMENT_SWITCHER_LABEL[environment])}
					{#if environment === $selectedEnvironment}
						<CheckSvg class="ml-auto size-4 shrink-0" />
					{/if}
				</button>
			{/each}
		</div>
	</div>
</Popup>
