<script lang="ts">
	import { MarkAsNoiseConfirmModal } from '$lib/shared/modals';
	import {
		openManualResolveModal,
		openPendingResolutionCommitModal,
		openPendingResolutionNextReleaseModal,
	} from '$lib/shared/resolve-error-button/lib/open-resolve-error-modals';
	import {
		ArrowNarrowLeftSvg,
		CheckSvg,
		CircleCheckSvg,
		GitCommitSvg,
		LoadingSpinnerSvg,
		RocketSvg,
		SearchSparkleSvg,
		VolumeOffSvg,
	} from '~ui/lib/assets';
	import { modals } from '~ui/lib/modals';
	import { canLaunchInvestigation, canManuallyResolveErrorGroup } from '../lib';
	import type { ErrorGroupActionsProps } from '../lib/error-group-actions-props';

	interface Props extends ErrorGroupActionsProps {
		showResolveOptions: boolean;
		changeResolveOptions: (show: boolean) => void;
		onModalOpen: () => void;
	}

	let {
		group,
		launching = false,
		onLaunchInvestigation,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
		onMarkAsNoiseSuccess,
		showResolveOptions,
		changeResolveOptions,
		onModalOpen,
	}: Props = $props();

	const showLaunch = $derived(
		Boolean(onLaunchInvestigation) && (launching || canLaunchInvestigation(group)),
	);
	const showResolve = $derived(canManuallyResolveErrorGroup(group));
	const actionClass =
		'flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-foreground-default hover:bg-background-overlay-hover focus-visible:bg-background-overlay-hover disabled:cursor-not-allowed disabled:opacity-50';
	const resolveInput = $derived({
		errorGroupId: group.id,
		onManualResolveSuccess,
		onPendingResolutionSuccess,
	});
	const resolveOptions = [
		{ label: 'Manually resolve', icon: CheckSvg, openModal: openManualResolveModal },
		{ label: 'Resolve by commit', icon: GitCommitSvg, openModal: openPendingResolutionCommitModal },
		{
			label: 'Resolve in next release',
			icon: RocketSvg,
			openModal: openPendingResolutionNextReleaseModal,
		},
	];

	const openNoiseModal = () => {
		onModalOpen();
		modals.show({
			title: 'Mark as noise',
			component: MarkAsNoiseConfirmModal,
			componentProps: { errorGroupId: group.id, onSuccess: onMarkAsNoiseSuccess },
		});
	};
</script>

{#if showResolveOptions && showResolve}
	<button type="button" class={actionClass} onclick={() => changeResolveOptions(false)}>
		<ArrowNarrowLeftSvg /> Back to actions
	</button>
	<div class="my-1 border-t border-border-overlay"></div>
	{#each resolveOptions as option (option.label)}
		<button
			type="button"
			class={actionClass}
			onclick={() => {
				onModalOpen();
				option.openModal(resolveInput);
			}}
		>
			<option.icon class={option.icon === GitCommitSvg ? 'rotate-90' : ''} />
			{option.label}
		</button>
	{/each}
{:else}
	{#if showLaunch}
		<button
			type="button"
			class={actionClass}
			disabled={launching}
			aria-busy={launching}
			onclick={onLaunchInvestigation}
		>
			{#if launching}
				<LoadingSpinnerSvg />
			{:else}
				<SearchSparkleSvg />
			{/if}
			{launching ? 'Launching…' : 'Launch investigation'}
		</button>
	{/if}
	{#if showResolve}
		<button type="button" class={actionClass} onclick={() => changeResolveOptions(true)}>
			<CircleCheckSvg /> Resolve error
		</button>
	{/if}
	<button type="button" class={actionClass} onclick={openNoiseModal}>
		<VolumeOffSvg /> Mark as noise
	</button>
{/if}
