<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { uuidv7 } from 'uuidv7';
	import InputLabel from '../../input/ui/input-label.svelte';
	import { getTextareaFieldClasses } from '../lib';

	type Props = {
		value?: string;
		sm?: boolean;
		md?: boolean;
		label?: string;
		hint?: string;
		error?: string;
		rows?: number;
		maxLength?: number;
		resize?: boolean;
	} & Omit<HTMLTextareaAttributes, 'value' | 'maxlength'>;

	let {
		class: className = '',
		value = $bindable(''),
		sm = false,
		md = false,
		placeholder,
		label,
		hint,
		error,
		rows = 4,
		maxLength,
		resize = true,
		disabled = false,
		...restProps
	}: Props = $props();

	const inputId = uuidv7();
	const classes = $derived(getTextareaFieldClasses(sm, md));
	const characterCount = $derived(value.length);
</script>

<div class={['flex w-full flex-col gap-1.5', className].filter(Boolean).join(' ')}>
	{#if label}
		<InputLabel {label} {hint} forId={inputId} />
	{/if}

	<div
		class={['textarea-field-wrapper relative flex min-w-0', sm && 'textarea-field-wrapper-sm'].join(
			' ',
		)}
	>
		<textarea
			id={inputId}
			{placeholder}
			{rows}
			{disabled}
			maxlength={maxLength}
			bind:value
			aria-invalid={error ? true : undefined}
			class={[
				'w-full min-w-0 rounded-md border bg-background-control font-sans transition-colors',
				resize ? 'resize-y' : 'resize-none',
				classes.fieldPadding,
				classes.minHeight,
				'text-foreground-default placeholder:text-foreground-muted',
				'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
				error
					? 'border-destructive-default focus:border-destructive-default'
					: 'border-border-default hover:border-border-strong focus:border-border-strong',
			]
				.filter(Boolean)
				.join(' ')}
			{...restProps}
		></textarea>
	</div>

	{#if maxLength !== undefined}
		<p class="text-right text-xs text-foreground-muted" aria-live="polite">
			{characterCount}/{maxLength}
		</p>
	{/if}

	{#if error}
		<p class="text-sm leading-body text-error" role="alert">{error}</p>
	{/if}
</div>

<style>
	/* iOS: 16px font avoids focus zoom; wrapper zoom keeps visual text-sm/xs size. */
	@media (hover: none) and (pointer: coarse) {
		.textarea-field-wrapper {
			zoom: 0.875;
		}

		.textarea-field-wrapper-sm {
			zoom: 0.75;
		}

		.textarea-field-wrapper :global(textarea) {
			font-size: 16px;
		}
	}
</style>
