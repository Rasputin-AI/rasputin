<script lang="ts">
	import { IntegrationCard } from '$lib/shared/integration-card';
	import type { OrganizationToolkitConnectionSummary } from '~core/data-types';
	import { Checkbox } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { bindProjectToolkit, unbindProjectToolkit } from '../lib';

	interface Props {
		projectId: string;
		connection: OrganizationToolkitConnectionSummary;
		bound: boolean;
		onBoundChange: (bound: boolean) => void;
	}

	let { projectId, connection, bound, onBoundChange }: Props = $props();

	let enabled = $derived(bound);
	let toggling = $state(false);

	const handleToggle = async () => {
		const next = enabled;
		toggling = true;

		try {
			const result = next
				? await bindProjectToolkit(projectId, connection.id)
				: await unbindProjectToolkit(projectId, connection.id);

			if (!result.success) {
				enabled = !next;
				toasts.error(result.errorMessage ?? 'Failed to update investigation tool');
				return;
			}

			onBoundChange(next);
		} finally {
			toggling = false;
		}
	};
</script>

<li class="min-w-0">
	<IntegrationCard
		name={connection.display_name}
		description={connection.display_name === connection.toolkit_name
			? connection.description
			: connection.toolkit_name}
		logoUrl={connection.logo_url}
	>
		{#snippet action()}
			<Checkbox
				bind:checked={enabled}
				disabled={toggling}
				aria-label={`Enable ${connection.display_name} for investigations`}
				onchange={handleToggle}
			/>
		{/snippet}
	</IntegrationCard>
</li>
