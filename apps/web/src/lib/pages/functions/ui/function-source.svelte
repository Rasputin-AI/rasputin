<script lang="ts">
	import { CodeSnippet } from '$lib/shared/code-snippet';
	import { projectContext } from '$lib/shared/stores';
	import type { CodeSnippet as CodeSnippetData, FunctionDetail } from '~core/data-types';
	import { buildGithubFileUrl } from '~core/lib/build-github-pr-url';
	import { LoadingSpinnerSvg } from '~ui/lib/assets';
	import { fetchFunctionSnippet } from '../lib/fetch-function-snippet';

	interface Props {
		projectId: string;
		detail: FunctionDetail;
	}

	let { projectId, detail }: Props = $props();

	let snippet = $state<CodeSnippetData | null>(null);
	let loading = $state(true);

	const githubUrl = $derived(
		snippet
			? buildGithubFileUrl(
					$projectContext.githubRepoFullName,
					snippet.release,
					snippet.path,
					snippet.target_line,
				)
			: null,
	);

	$effect(() => {
		snippet = null;

		if (!detail.function.source_range) {
			loading = false;
			return;
		}

		let cancelled = false;
		loading = true;

		void fetchFunctionSnippet(projectId, detail.function.logical_key, detail.source_release)
			.then((payload) => {
				if (!cancelled) snippet = payload.snippet;
			})
			.catch(() => {})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});
</script>

{#if loading}
	<p class="flex items-center gap-2 border-b border-border-default pb-5 text-xs text-foreground-lighter" role="status">
		<LoadingSpinnerSvg class="size-3.5" />
		Loading function source…
	</p>
{:else if snippet}
	<section aria-label="Function source" class="space-y-2 border-b border-border-default pb-5">
		<div class="flex min-w-0 items-center gap-3 text-xs text-foreground-lighter">
			<p class="min-w-0 flex-1 truncate font-mono" title={snippet.path}>{snippet.path}</p>
			{#if githubUrl}
				<a
					href={githubUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="shrink-0 font-medium text-foreground-light hover:text-foreground-default transition-colors flex items-center gap-1"
					title={snippet.release}
				>
				<span
					aria-hidden="true"
					class="h-3.5 w-3.5 shrink-0 bg-current"
					style:mask="url('/logos/github-logo-inline-white.svg') center / contain no-repeat"
				></span>
				    View on GitHub
				</a>
			{/if}
		</div>
		<CodeSnippet {snippet} loading={false} />
	</section>
{/if}
