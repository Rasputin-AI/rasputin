<script lang="ts">
	import { projectContext } from '$lib/shared/stores';
	import type { FunctionDetail, FunctionListItem } from '~core/data-types';
	import { buildGithubFileUrl } from '~core/lib/build-github-pr-url';
	import { formatRelativeCompactTime } from '~utils/date';
	import { formatFunctionSourceLocation } from '../lib/format-function-source-location';

	interface Props {
		item: FunctionListItem;
		detail: FunctionDetail | null;
		sourcePath: string | null;
	}

	let { item, detail, sourcePath }: Props = $props();

	const name = $derived(item.binding_name ?? 'Anonymous function');
	const sourceLocation = $derived(formatFunctionSourceLocation(item.path, item.source_range));

	const observed = $derived(
		item.last_observed_at
			? `Last observed ${formatRelativeCompactTime(item.last_observed_at)}`
			: null,
	);

	const subtitle = $derived([sourceLocation, observed].filter(Boolean).join(' · '));

	const githubUrl = $derived(
		buildGithubFileUrl(
			$projectContext.githubRepoFullName,
			detail?.source_release ?? item.release,
			sourcePath,
			item.source_range?.start_line,
		),
	);
</script>

<section class="space-y-3" aria-label="Function info">
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<h2 class="truncate font-mono text-lg font-medium" title={name}>{name}</h2>
			<p class="truncate text-xs text-foreground-lighter" title={subtitle}>{subtitle}</p>
		</div>
		{#if githubUrl}
			<a
				href={githubUrl}
				target="_blank"
				rel="noopener noreferrer"
				class="flex shrink-0 items-center gap-1 text-xs font-medium text-foreground-light transition-colors hover:text-foreground-default"
			>
				<span
					aria-hidden="true"
					class="h-3 w-3 shrink-0 bg-current"
					style:mask="url('/logos/github-logo-inline-white.svg') center / contain no-repeat"
				></span>
				View source
			</a>
		{/if}
	</div>
</section>
