<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { ProjectSchema } from '~db/schemas';
	import { CubeSvg, TrashSvg } from '~ui/lib/assets';
	import { KebabMenu } from '~ui/lib/components';

	interface Props {
		project: ProjectSchema;
		openDeleteProjectModal: (project: ProjectSchema) => void;
	}

	let { project, openDeleteProjectModal }: Props = $props();

	const kebabMenuActions = [
		{
			label: 'Delete project',
			icon: TrashSvg,
			destructive: true,
			onClick: () => openDeleteProjectModal(project),
		},
	];
</script>

<a class="contents" href={ROUTES.web.dashboard.project(project.id)}>
	<article
		class="group relative flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-background-alternative/60"
	>
		<div class="flex min-w-0 flex-1 items-center gap-2.5">
			<CubeSvg class="size-4 shrink-0 text-foreground-lighter" />
			<span class="truncate text-sm text-foreground-default">{project.name}</span>
		</div>

		<KebabMenu actions={kebabMenuActions} />
	</article>
</a>
