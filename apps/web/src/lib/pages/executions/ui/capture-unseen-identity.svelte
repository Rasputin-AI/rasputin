<script lang="ts">
	import type { RecordableExecutionKind } from '~core/lib/execution-recording-key';
	import type { Environment } from '~db/schemas/schema-primitives';
	import { Dropdown, Input } from '~ui/lib/components';
	import { CAPTURE_ENVIRONMENT_OPTIONS } from '../lib/capture-environment-options';
	import { CAPTURE_HTTP_METHOD_OPTIONS, CAPTURE_KIND_OPTIONS } from '../lib/capture-kind-options';

	interface Props {
		environment: Environment;
		kind: RecordableExecutionKind;
		httpMethod: string;
		route: string;
		name: string;
		submitting: boolean;
		routeError?: string;
		nameError?: string;
	}

	let {
		environment = $bindable(),
		kind = $bindable(),
		httpMethod = $bindable(),
		route = $bindable(),
		name = $bindable(),
		submitting,
		routeError,
		nameError,
	}: Props = $props();
</script>

<Dropdown
	sm
	label="Environment"
	hint="Must match the environment your SDK reports"
	options={CAPTURE_ENVIRONMENT_OPTIONS}
	bind:value={environment}
	disabled={submitting}
/>

<Dropdown
	sm
	label="Kind"
	options={CAPTURE_KIND_OPTIONS}
	bind:value={kind}
	disabled={submitting}
/>

{#if kind === 'http'}
	<Dropdown
		sm
		label="Method"
		options={CAPTURE_HTTP_METHOD_OPTIONS}
		bind:value={httpMethod}
		disabled={submitting}
	/>

	<Input
		sm
		label="Route"
		hint="Use the template your framework reports, like /users/:id"
		placeholder="/users/:id"
		bind:value={route}
		error={routeError}
		disabled={submitting}
	/>
{:else}
	<Input
		sm
		label="Name"
		hint="Must match the name your SDK reports"
		placeholder="send-welcome-email"
		bind:value={name}
		error={nameError}
		disabled={submitting}
	/>
{/if}
