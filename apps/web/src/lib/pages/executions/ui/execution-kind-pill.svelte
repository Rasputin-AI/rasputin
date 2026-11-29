<script lang="ts">
	import type { RuntimeExecutionKind } from '~db/schemas';
	import {
		executionKindPillClass,
		formatExecutionKindLabel,
	} from '../lib/format-execution-type-title';

	interface Props {
		kind: RuntimeExecutionKind;
	}

	let { kind }: Props = $props();
</script>

<span
	class={[
		'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
		executionKindPillClass(kind),
	]}
>
	{formatExecutionKindLabel(kind)}
</span>
