<script lang="ts">
	import { goto } from '$app/navigation';
	import { recordingQuotaExhausted } from '$lib/shared/billing';
	import { organizationUsage, selectedEnvironment, user } from '$lib/shared/stores';
	import { ROUTES } from '~core/constants';
	import type { CreateExecutionRecordingSessionPayload, FunctionListSort } from '~core/data-types';
	import { PlusSvg, SearchSvg } from '~ui/lib/assets';
	import { Button, Dropdown, Input, Wrapper } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { toastRecordingQuotaExhausted } from '../lib/toast-recording-quota';
	import CaptureUnseenSessionModal from './capture-unseen-session-modal.svelte';
	import ExecutionTypeList from './execution-type-list.svelte';

	interface Props {
		projectId: string;
	}

	let { projectId }: Props = $props();

	let search = $state('');
	let query = $state('');
	let sort = $state<FunctionListSort>('calls');

	const environment = $derived($selectedEnvironment);
	const listKey = $derived(`${projectId}:${environment}:${query}:${sort}`);
	const quotaExhausted = $derived(recordingQuotaExhausted($organizationUsage.data));

	const sortOptions: { value: FunctionListSort; label: string }[] = [
		{ value: 'calls', label: 'Most calls' },
		{ value: 'average', label: 'Highest average' },
		{ value: 'failure', label: 'Highest failure rate' },
	];

	const openCapture = () => {
		if (quotaExhausted) {
			toastRecordingQuotaExhausted($user?.organization?.id);
			return;
		}

		modals.show({
			title: 'Capture recordings',
			component: CaptureUnseenSessionModal,
			componentProps: {
				projectId,
				onCreated: (created: CreateExecutionRecordingSessionPayload) => {
					void goto(
						ROUTES.web.dashboard.projectExecutionType(projectId, created.execution_type_id),
					);
				},
			},
		});
	};

	$effect(() => {
		const nextQuery = search.trim();

		const timeout = setTimeout(() => {
			query = nextQuery;
		}, 300);

		return () => clearTimeout(timeout);
	});
</script>

<Wrapper
	class="no-scrollbar flex h-full min-h-0 flex-col overflow-hidden px-4 pt-12 pb-6 sm:px-2"
>
	<div class="mx-auto flex h-full min-h-0 w-full max-w-300 flex-col">
		<div class="shrink-0">
			<div class="mb-4 flex items-start justify-between gap-4">
				<h1 class="text-2xl font-medium tracking-tight">Executions</h1>
				<Button
					primary
					sm
					class="shrink-0"
					disabled={quotaExhausted}
					title={quotaExhausted ? 'Recording quota for this period has been reached' : undefined}
					onclick={openCapture}
				>
					Capture
					{#snippet icon()}
						<PlusSvg />
					{/snippet}
				</Button>
			</div>
			<div class="mb-6 flex flex-wrap items-center gap-2">
				<div class="w-full max-w-64">
					<Input sm placeholder="Search for an execution" bind:value={search} prefix={SearchSvg} />
				</div>
				<div class="w-52">
					<Dropdown sm prefix="Sort by" options={sortOptions} bind:value={sort} />
				</div>
			</div>
		</div>
		<ExecutionTypeList
			class="min-h-0 flex-1"
			{projectId}
			{environment}
			{query}
			{listKey}
			{sort}
		/>
	</div>
</Wrapper>
