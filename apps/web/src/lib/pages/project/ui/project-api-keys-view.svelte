<script lang="ts">
	import type { ProjectApiKeySummary } from '~core/data-types';
	import type { ProjectSchema } from '~db/schemas';
	import { PlusSvg, TrashSvg } from '~ui/lib/assets';
	import { Button } from '~ui/lib/components';
	import { modals } from '~ui/lib/modals';
	import { formatRelativeTimeAgo } from '~utils/date';
	import { CreateProjectApiKeyModal, DeleteProjectApiKeyModal } from '.';

	interface Props {
		project: ProjectSchema;
		apiKeys: ProjectApiKeySummary[];
		onChanged: () => void;
	}

	let { project, apiKeys, onChanged }: Props = $props();

	const openCreateModal = () => {
		modals.show({
			title: 'Create API key',
			component: CreateProjectApiKeyModal,
			componentProps: { project, onCreated: onChanged },
		});
	};

	const openDeleteModal = (apiKey: ProjectApiKeySummary) => {
		modals.show({
			title: 'Delete API key',
			component: DeleteProjectApiKeyModal,
			componentProps: {
				projectId: project.id,
				apiKey,
				onDeleted: onChanged,
			},
		});
	};
</script>

<section class="flex flex-col gap-4">
  <h2 class="text-lg font-medium text-foreground-default">API keys</h2>
  <div class="flex items-center justify-between gap-4">
    <p class="text-sm text-foreground-light">
      Secret values are only shown once when a key is created.
    </p>
    <Button sm onclick={openCreateModal}>
      {#snippet icon()}
        <PlusSvg />
      {/snippet}
      Create API key
    </Button>
  </div>

  {#if apiKeys.length === 0}
    <div
      class="rounded-lg border border-dashed border-border-default bg-background-surface-100 px-4 py-10 text-center text-sm text-foreground-light"
    >
      No API keys yet.
    </div>
  {:else}
    <div
      class="overflow-hidden rounded-lg border border-border-default bg-background-surface-100 shadow-sm"
    >
      <ul class="divide-y divide-border-muted">
        {#each apiKeys as apiKey (apiKey.id)}
          <li class="flex items-center gap-3 px-4 py-3">
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-foreground-default">
                {apiKey.name}
              </p>
              <p class="text-xs text-foreground-light">
                Created {formatRelativeTimeAgo(apiKey.created_at, "")}
              </p>
            </div>
            {#if apiKeys.length > 1}
              <button
                type="button"
                aria-label="Delete API key"
                onclick={() => openDeleteModal(apiKey)}
                class="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1.5 text-foreground-lighter transition-colors hover:bg-background-alternative hover:text-error focus-visible:outline-none"
              >
                <TrashSvg class="size-4" />
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
