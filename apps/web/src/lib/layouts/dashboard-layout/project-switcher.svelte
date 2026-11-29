<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { type ProjectSummary, projectSummaries } from '$lib/shared/stores';
	import { CheckSvg, CubeSvg, DirectionSvg, LoadingSpinnerSvg } from '~ui/lib/assets';
	import { Popup } from '~ui/lib/components';
	import { hrefForSwitchedProject } from './lib/href-for-switched-project';

	interface Props {
		projectId: string;
		activeProject: ProjectSummary;
	}

	let { projectId, activeProject }: Props = $props();

	let open = $state(false);
	let buttonEl = $state<HTMLButtonElement>();

	const activeName = $derived(activeProject.name);

	const switchProject = (nextProjectId: string) => {
		open = false;
		if (nextProjectId === projectId) return;
		void goto(hrefForSwitchedProject(page.url.pathname, projectId, nextProjectId));
	};
</script>

<div
	class="flex max-w-56 items-center overflow-hidden rounded-sm text-sm leading-none text-foreground-default"
>
	<span class="flex h-8 min-w-0 items-center gap-2 overflow-hidden rounded-sm p-1">
		<CubeSvg class="size-4 shrink-0 text-foreground-lighter" />
		<span class="min-w-0 truncate font-medium">{activeName}</span>
	</span>
	<button
		bind:this={buttonEl}
		type="button"
		onclick={() => (open = !open)}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label="Switch project"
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
	class="w-56 p-1"
>
	<div role="menu" aria-label="Projects">
		{#if $projectSummaries.loading}
			<div class="flex items-center justify-center py-6 text-foreground-lighter">
				<LoadingSpinnerSvg />
			</div>
		{:else}
			<div class="flex max-h-64 flex-col gap-0.5 overflow-y-auto">
				{#each $projectSummaries.projects as project (project.id)}
					<button
						type="button"
						role="menuitemradio"
						aria-checked={project.id === projectId}
						onclick={() => switchProject(project.id)}
						class={[
							'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors',
							project.id === projectId
								? 'bg-background-alternative-200 font-medium text-foreground-default'
								: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default',
						]}
					>
						<CubeSvg class="size-4 shrink-0 text-foreground-lighter" />
						<span class="min-w-0 flex-1 truncate">{project.name}</span>
						{#if project.id === projectId}
							<CheckSvg class="size-4 shrink-0" />
						{/if}
					</button>
				{/each}
			</div>
		{/if}
	</div>
</Popup>
