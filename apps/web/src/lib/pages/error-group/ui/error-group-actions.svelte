<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { DotsVerticalSvg } from '~ui/lib/assets';
	import { Button, Popup } from '~ui/lib/components';
	import { isNoiseErrorGroup } from '../lib';
	import type { ErrorGroupActionsProps } from '../lib/error-group-actions-props';
	import ErrorGroupActionOptions from './error-group-action-options.svelte';

	let {
		group,
		launching = false,
		onLaunchInvestigation,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
		onMarkAsNoiseSuccess,
	}: ErrorGroupActionsProps = $props();

	let open = $state(false);
	let showResolveOptions = $state(false);
	let anchor = $state<HTMLDivElement>();
	let panel = $state<HTMLDivElement>();
	let closeTimer: ReturnType<typeof setTimeout> | undefined;

	const keepOpen = () => {
		clearTimeout(closeTimer);
		open = true;
	};

	const close = () => {
		clearTimeout(closeTimer);
		open = false;
		showResolveOptions = false;
	};

	const scheduleClose = () => {
		clearTimeout(closeTimer);
		closeTimer = setTimeout(() => {
			if (
				anchor?.matches(':hover') ||
				panel?.matches(':hover') ||
				anchor?.contains(document.activeElement) ||
				panel?.contains(document.activeElement)
			) {
				return;
			}
			close();
		}, 100);
	};

	const changeResolveOptions = async (show: boolean) => {
		showResolveOptions = show;
		await tick();
		panel?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
	};

	onDestroy(() => clearTimeout(closeTimer));
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && open) {
			close();
			anchor?.querySelector('button')?.focus();
		}
	}}
/>

{#if !isNoiseErrorGroup(group)}
	<div bind:this={anchor}>
		<Button
			sm
			aria-haspopup="true"
			aria-expanded={open}
			onpointerenter={keepOpen}
			onpointerleave={scheduleClose}
			onblur={scheduleClose}
			onclick={keepOpen}
		>
			Actions
			{#snippet icon()}
				<DotsVerticalSvg />
			{/snippet}
		</Button>
	</div>
	<Popup {open} {anchor} onClose={close} align="end" side="bottom" class="p-1">
		<div
			bind:this={panel}
			role="group"
			aria-label="Error actions"
			class="flex min-w-56 flex-col gap-0.5"
			onpointerenter={keepOpen}
			onpointerleave={scheduleClose}
			onfocusin={keepOpen}
			onfocusout={scheduleClose}
		>
			<ErrorGroupActionOptions
				{group}
				{launching}
				{onLaunchInvestigation}
				{onManualResolveSuccess}
				{onPendingResolutionSuccess}
				{onMarkAsNoiseSuccess}
				{showResolveOptions}
				{changeResolveOptions}
				onModalOpen={close}
			/>
		</div>
	</Popup>
{/if}
