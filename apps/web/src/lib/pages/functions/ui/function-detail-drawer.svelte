<script lang="ts">
	import type { FunctionListItem, FunctionListRange } from '~core/data-types';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { Drawer } from '~ui/lib/components';
	import FunctionInspector from './function-inspector.svelte';

	interface Props {
		projectId: string;
		item: FunctionListItem;
		environment: Environment;
		range: FunctionListRange;
		to?: string;
		from?: string;
		executionTypeId?: string;
		onClose: () => void;
	}

	let { projectId, item, environment, range, to, from, executionTypeId, onClose }: Props = $props();
</script>

<Drawer
	open
	onClose={onClose}
	title={item.binding_name ?? 'Anonymous function'}
	class="[&_h2]:break-all"
	widthClass="w-[min(48rem,100vw)]"
	bodyClass="px-6 py-5 sm:px-5"
>
	<FunctionInspector {projectId} {item} {environment} {range} {from} {to} {executionTypeId} />
</Drawer>
