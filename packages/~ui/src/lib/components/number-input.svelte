<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { uuidv7 } from 'uuidv7';
	import InputLabel from './input/ui/input-label.svelte';

	type Props = {
		value?: number;
		min?: number;
		max?: number;
		/** Applied on blur when the field is empty or invalid. */
		fallback?: number;
		sm?: boolean;
		label?: string;
		hint?: string;
		error?: string;
		class?: string;
	} & Omit<HTMLInputAttributes, 'value' | 'type' | 'min' | 'max'>;

	let {
		class: className = '',
		value = $bindable(0),
		min,
		max,
		fallback,
		sm = false,
		placeholder,
		label,
		hint,
		error,
		disabled = false,
		onblur,
		onfocus,
		...restProps
	}: Props = $props();

	const inputId = uuidv7();
	let text = $state(String(value));
	let isFocused = $state(false);

	const fieldPadding = $derived(sm ? 'py-1 px-2.5 text-xs' : 'py-2 px-3 text-sm');

	function clamp(n: number) {
		let next = n;
		if (min != null) next = Math.max(min, next);
		if (max != null) next = Math.min(max, next);
		return next;
	}

	function commit() {
		if (text.trim() === '') {
			value = fallback ?? min ?? 0;
		} else {
			const parsed = Number.parseInt(text, 10);
			value = Number.isFinite(parsed) ? clamp(parsed) : (fallback ?? min ?? 0);
		}

		text = String(value);
	}

	$effect(() => {
		if (!isFocused) {
			text = String(value);
		}
	});

	function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
		const digits = event.currentTarget.value.replace(/\D/g, '');
		text = digits;
		event.currentTarget.value = digits;

		if (digits === '') {
			return;
		}

		const parsed = Number.parseInt(digits, 10);
		if (Number.isFinite(parsed)) {
			value = clamp(parsed);
		}
	}

	function handleFocus(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = true;
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
		isFocused = false;
		commit();
		onblur?.(event);
	}
</script>

<div class={['flex w-full flex-col gap-1.5', className].filter(Boolean).join(' ')}>
	{#if label}
		<InputLabel {label} {hint} forId={inputId} />
	{/if}

	<div
		class={['input-field-wrapper relative flex min-w-0', sm && 'input-field-wrapper-sm'].join(' ')}
	>
		<input
			id={inputId}
			type="text"
			inputmode="numeric"
			autocomplete="off"
			{placeholder}
			{disabled}
			value={text}
			aria-invalid={error ? true : undefined}
			class={[
				'w-full min-w-0 rounded-md border bg-background-control font-sans transition-colors',
				fieldPadding,
				'text-foreground-default placeholder:text-foreground-muted tabular-nums',
				'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
				error
					? 'border-destructive-default focus:border-destructive-default'
					: 'border-border-default hover:border-border-strong focus:border-border-strong'
			]
				.filter(Boolean)
				.join(' ')}
			oninput={handleInput}
			onfocus={handleFocus}
			onblur={handleBlur}
			{...restProps}
		/>
	</div>

	{#if error}
		<p class="text-sm leading-body text-error" role="alert">{error}</p>
	{/if}
</div>

<style>
	@media (hover: none) and (pointer: coarse) {
		.input-field-wrapper {
			zoom: 0.875;
		}

		.input-field-wrapper-sm {
			zoom: 0.75;
		}

		.input-field-wrapper :global(input) {
			font-size: 16px;
		}
	}
</style>
