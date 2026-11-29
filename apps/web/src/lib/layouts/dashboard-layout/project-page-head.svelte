<script lang="ts">
	import { WEB_APP_PAGE_HEAD } from '~core/constants';
	import { Head } from '~ui/lib/components';
	import { getDashboardProject } from './lib/dashboard-project-context';

	const getProject = getDashboardProject();

	const project = $derived(getProject());
	const title = $derived(project?.name ?? 'Project');

	const description = $derived(
		project ? WEB_APP_PAGE_HEAD.project.description : WEB_APP_PAGE_HEAD.projectLoading.description,
	);
</script>

<Head {title} {description} />
