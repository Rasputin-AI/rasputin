<script lang="ts">
	import type { ProjectDsnSummary } from '~core/data-types';
	import { PlusSvg, TrashSvg } from '~ui/lib/assets';
	import { Button, Input } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { toasts } from '~ui/lib/toasts';
	import { createProjectDsn } from '../lib';
	import { DeleteProjectDsnModal } from '.';

	interface Props {
		projectId: string;
		dsns: ProjectDsnSummary[];
		onChanged: () => void;
	}

	let { projectId, dsns, onChanged }: Props = $props();

	let creating = $state(false);

	const createDsn = async () => {
		creating = true;
		try {
			const result = await createProjectDsn(projectId);
			if (!result.success) {
				toasts.error(result.errorMessage ?? 'Failed to create DSN');
				return;
			}
			onChanged();
			toasts.success('DSN created');
		} finally {
			creating = false;
		}
	};

	const openDeleteModal = (dsn: ProjectDsnSummary) => {
		modals.show({
			title: 'Delete DSN',
			component: DeleteProjectDsnModal,
			componentProps: {
				projectId,
				dsn,
				onDeleted: onChanged,
			},
		});
	};
</script>

<div class="flex flex-col gap-4">
	<div class="flex items-center justify-between gap-4">
		<Button sm onclick={createDsn} disabled={creating} loading={creating}>
			{#snippet icon()}
				<PlusSvg />
			{/snippet}
			Create DSN
		</Button>
	</div>

	<div
		class="overflow-hidden"
	>
		<ul class="divide-y divide-border-muted">
			{#each dsns as dsn (dsn.id)}
				<li class="flex items-center gap-3">
					<Input class="font-mono" name="dsn-{dsn.id}" value={dsn.dsn} readonly copyable />
					{#if dsns.length > 1}
						<button
							type="button"
							aria-label="Delete DSN"
							onclick={() => openDeleteModal(dsn)}
							class="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1.5 text-foreground-lighter transition-colors hover:bg-background-alternative hover:text-error focus-visible:outline-none"
						>
							<TrashSvg class="size-4" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
</div>
