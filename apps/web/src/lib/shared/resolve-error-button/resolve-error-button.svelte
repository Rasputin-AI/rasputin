<script lang="ts">
	import { onMount } from 'svelte';
	import type {
		ErrorGroupPendingResolutionSchema,
		InvestigationActionResultSchema,
	} from '~core/data-types';
	import { CheckSvg, CircleCheckSvg, GitCommitSvg, RocketSvg } from '~ui/lib/assets';
	import { Button, Popup } from '~ui/lib/components';
	import {
		openManualResolveModal,
		openPendingResolutionCommitModal,
		openPendingResolutionNextReleaseModal,
	} from './lib/open-resolve-error-modals';

	interface Props {
		errorGroupId: string;
		onManualResolveSuccess: (input: { result: InvestigationActionResultSchema }) => void;
		onPendingResolutionSuccess: (input: { result: ErrorGroupPendingResolutionSchema }) => void;
		popUpSide?: 'top' | 'bottom';
		sm?: boolean;
	}

	let {
		errorGroupId,
		popUpSide = 'bottom',
		sm = false,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
	}: Props = $props();

	let open = $state(false);
	let anchorEl = $state<HTMLDivElement>();
	let closeTimer: ReturnType<typeof setTimeout> | undefined;

	const modalInput = $derived({
		errorGroupId,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
	});

	const keepOpen = () => {
		clearTimeout(closeTimer);
		open = true;
	};

	const scheduleClose = () => {
		clearTimeout(closeTimer);
		closeTimer = setTimeout(() => {
			open = false;
		}, 100);
	};

	const openOption = (openModal: (input: typeof modalInput) => void) => {
		open = false;
		openModal(modalInput);
	};

	onMount(() => () => clearTimeout(closeTimer));
</script>

<div bind:this={anchorEl} class="w-fit">
	<Button
		{sm}
		aria-haspopup="true"
		aria-expanded={open}
		onpointerenter={keepOpen}
		onpointerleave={scheduleClose}
	>
		Resolve error
		{#snippet icon()}
			<CircleCheckSvg class={sm ? '' : 'size-4'} />
		{/snippet}
	</Button>
</div>

<Popup
	open={open && !!anchorEl}
	anchor={anchorEl}
	onClose={() => (open = false)}
	align="end"
	side={popUpSide}
	class="p-1"
>
	<div
		role="group"
		aria-label="Resolve error"
		class="flex min-w-52 flex-col gap-0.5"
		onpointerenter={keepOpen}
		onpointerleave={scheduleClose}
	>
		<button
			type="button"
			class="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 text-left text-sm text-foreground-default hover:bg-background-overlay-hover"
			onclick={() => openOption(openManualResolveModal)}
		>
		    <CheckSvg />
			Manually resolve
		</button>
		<button
			type="button"
			class="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 text-left text-sm text-foreground-default hover:bg-background-overlay-hover"
			onclick={() => openOption(openPendingResolutionCommitModal)}
		>
			<span class="rotate-90"><GitCommitSvg /></span>
			Resolve by commit
		</button>
		<button
			type="button"
			class="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 text-left text-sm text-foreground-default hover:bg-background-overlay-hover"
			onclick={() => openOption(openPendingResolutionNextReleaseModal)}
		>
			<RocketSvg />
			Resolve in next release
		</button>
	</div>
</Popup>
