<script lang="ts">
	import { GithubLogo } from '$lib/shared/github';
</script>

<div class="flex gap-3">
	<div class="flex size-9 shrink-0 items-center justify-center rounded">
		<GithubLogo class="size-7" />
	</div>

	<div class="flex min-w-0 flex-col gap-0.5 pt-0.5">
		<h3 class="font-medium text-foreground-default">GitHub</h3>
		<p class="text-sm leading-relaxed text-foreground-lighter">
			Link a repository to this project for deployment tracking and error diagnosis.
		</p>
	</div>
</div>
