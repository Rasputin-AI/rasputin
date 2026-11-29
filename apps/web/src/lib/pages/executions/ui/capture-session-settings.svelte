<script lang="ts">
	import { Input } from '~ui/lib/components';
	import type { CaptureSettingPlaceholders } from '../lib/capture-setting-placeholders';
	import type {
		CaptureOverrideFieldErrors,
		CaptureOverrideFields,
	} from '../lib/parse-capture-overrides';

	interface Props {
		fields: CaptureOverrideFields;
		placeholders: CaptureSettingPlaceholders;
		disabled: boolean;
		errors?: CaptureOverrideFieldErrors;
	}

	let { fields = $bindable(), placeholders, disabled, errors = {} }: Props = $props();
</script>

<p class="text-xs leading-relaxed text-foreground-lighter">
	Leave a field empty to keep what your app already uses. A value you enter applies only for this
	capture session, can be higher or lower than the app default, and reverts when the session ends.
</p>

<Input
	sm
	label="How deep to follow nested objects"
	placeholder={placeholders.maxDepth}
	bind:value={fields.maxDepth}
	error={errors.maxDepth}
	{disabled}
/>
<Input
	sm
	label="Keys per object"
	placeholder={placeholders.maxObjectKeys}
	bind:value={fields.maxObjectKeys}
	error={errors.maxObjectKeys}
	{disabled}
/>
<Input
	sm
	label="Items per array"
	placeholder={placeholders.maxArrayElements}
	bind:value={fields.maxArrayElements}
	error={errors.maxArrayElements}
	{disabled}
/>
<Input
	sm
	label="Characters per string"
	placeholder={placeholders.maxStringLength}
	bind:value={fields.maxStringLength}
	error={errors.maxStringLength}
	{disabled}
/>
<Input
	sm
	label="Max size per value (bytes)"
	placeholder={placeholders.maxSerializedValueBytes}
	bind:value={fields.maxSerializedValueBytes}
	error={errors.maxSerializedValueBytes}
	{disabled}
/>
<Input
	sm
	label="Times to record each function"
	placeholder={placeholders.maxCapturedCallsPerFunction}
	bind:value={fields.maxCapturedCallsPerFunction}
	error={errors.maxCapturedCallsPerFunction}
	{disabled}
/>
<Input
	sm
	label="Max pause while capturing (ms)"
	placeholder={placeholders.maxExecutionHoldMs}
	bind:value={fields.maxExecutionHoldMs}
	error={errors.maxExecutionHoldMs}
	{disabled}
/>
<Input
	sm
	label="Extra field names to hide"
	placeholder={placeholders.redactKeys}
	bind:value={fields.redactKeys}
	{disabled}
/>
<Input
	sm
	label="Extra files to skip"
	placeholder={placeholders.excludeSources}
	bind:value={fields.excludeSources}
	{disabled}
/>
