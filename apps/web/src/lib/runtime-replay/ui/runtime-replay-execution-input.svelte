<script lang="ts">
	import type { KnownReplayBinding } from '~core/lib/runtime-replay';
	import { Tooltip } from '~ui/lib/components';
	import RuntimeReplayValueRow from './runtime-replay-value-row.svelte';

	interface Props {
		binding: KnownReplayBinding;
	}

	let { binding }: Props = $props();
</script>

<section class="border-b border-border-default px-4 py-4">
	<div class="mb-2 flex items-center gap-1.5">
		<h2 class="text-xs font-medium tracking-[0.08em] text-foreground-lighter uppercase">Input</h2>
		<Tooltip
			content="The value passed in when this execution started. This is the entry point of the run."
			classes={{ helpIcon: 'size-3.5' }}
		/>
	</div>
	<div class="font-mono text-[13.5px]">
		<RuntimeReplayValueRow binding={binding} />
	</div>
</section>
