<script lang="ts">
	import {
		DEFAULT_EXECUTION_RECORDING_COUNT,
		DEFAULT_EXECUTION_RECORDING_DURATION_MS,
		MINUTE_MS,
	} from '~core/constants';
	import { Input } from '~ui/lib/components';
	import { captureSettingPlaceholders } from '../lib/capture-setting-placeholders';
	import type {
		CaptureOverrideFieldErrors,
		CaptureOverrideFields,
	} from '../lib/parse-capture-overrides';
	import CaptureSessionSettings from './capture-session-settings.svelte';

	interface Props {
		count: string;
		durationMinutes: string;
		fields: CaptureOverrideFields;
		submitting: boolean;
		countError?: string;
		durationError?: string;
		error?: string;
		fieldErrors?: CaptureOverrideFieldErrors;
	}

	let {
		count = $bindable(),
		durationMinutes = $bindable(),
		fields = $bindable(),
		submitting,
		countError,
		durationError,
		error,
		fieldErrors = {},
	}: Props = $props();

	const placeholders = captureSettingPlaceholders();
	const defaultCount = DEFAULT_EXECUTION_RECORDING_COUNT;
	const defaultMinutes = DEFAULT_EXECUTION_RECORDING_DURATION_MS / MINUTE_MS;
	let advancedOpen = $state(false);
	const hasOverrideErrors = $derived(Object.keys(fieldErrors).length > 0);
</script>

<p class="text-sm leading-relaxed text-foreground-light">
	We'll save the next {count || defaultCount} times this runs so you can replay them. If they don't
	all happen within {durationMinutes || defaultMinutes} minutes, we'll stop waiting.
</p>

<div class="flex flex-col gap-3">
	<Input sm label="How many runs" bind:value={count} error={countError} disabled={submitting} />
	<Input
		sm
		label="Stop after (minutes)"
		bind:value={durationMinutes}
		error={durationError}
		disabled={submitting}
	/>
	{#if error}
		<p class="text-sm text-error" role="alert">{error}</p>
	{/if}
	<details
		class="group"
		open={hasOverrideErrors || advancedOpen}
		ontoggle={(e) => {
			advancedOpen = e.currentTarget.open;
		}}
	>
		<summary class="cursor-pointer text-sm text-foreground-light hover:text-foreground-default">
			Advanced settings
		</summary>
		<div class="mt-3 flex flex-col gap-3">
			<CaptureSessionSettings
				bind:fields
				{placeholders}
				disabled={submitting}
				errors={fieldErrors}
			/>
		</div>
	</details>
</div>
