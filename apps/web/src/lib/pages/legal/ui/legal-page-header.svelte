<script lang="ts">
	import type { PolicyDate } from '../lib/legal-policy';

	interface Props {
		title: string;
		description: string;
		createdOn: PolicyDate;
		updatedOn: PolicyDate;
	}

	let { title, description, createdOn, updatedOn }: Props = $props();
</script>

<header class="mb-12 border-b border-border-default pb-10">
	<h1 class="text-4xl font-medium tracking-tight text-balance text-foreground-default sm:text-2xl">
		{title}
	</h1>

	<dl class="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground-lighter">
		<div>
			<dt class="text-foreground-muted">Created</dt>
			<dd><time datetime={createdOn.iso}>{createdOn.label}</time></dd>
		</div>
		<div>
			<dt class="text-foreground-muted">Last updated</dt>
			<dd><time datetime={updatedOn.iso}>{updatedOn.label}</time></dd>
		</div>
	</dl>

	<p class="mt-6 max-w-2xl text-lg leading-relaxed text-foreground-light sm:text-base">
		{description}
	</p>
</header>
