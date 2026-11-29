<script lang="ts">
	import { Tooltip } from '~ui/lib/components';
	import type { ErrorGroupStackRow } from '../lib';

	interface Props {
		rows: ErrorGroupStackRow[];
	}

	let { rows }: Props = $props();
</script>

{#if rows.length > 0}
	<details>
		<summary class="cursor-pointer select-none text-sm font-medium text-foreground-default">
			<span class="inline-flex items-center gap-1">
				<span>How it got there</span>
				<span class="flex items-center justify-center" role="presentation" onclick={(event) => event.stopPropagation()}>
					<Tooltip content="This shows the call path to the error. These are the functions that executed before the error occurred. Read from top to bottom to understand how the program reached the point of failure." />
				</span>
			</span>
		</summary>
		<ol class="mt-2 space-y-1 font-mono text-xs text-foreground-light">
			{#each rows as row (row.key)}
				{#if row.kind === 'frame'}
					<li class="break-all">{row.label}</li>
				{:else}
					<li class="pl-3 text-foreground-lighter">
						<details>
							<summary class="cursor-pointer select-none">
								{row.count}
								{row.count === 1 ? 'library frame' : 'library frames'}
							</summary>
							<ol class="mt-1 space-y-1 pl-3">
								{#each row.frames as frame, frameIndex (`${row.key}:${frameIndex}`)}
									<li class="break-all">{frame}</li>
								{/each}
							</ol>
						</details>
					</li>
				{/if}
			{/each}
		</ol>
	</details>
{/if}
