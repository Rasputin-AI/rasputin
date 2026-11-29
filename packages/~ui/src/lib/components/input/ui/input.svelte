<script lang="ts">
	import type { Component } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { uuidv7 } from 'uuidv7';
	import './input-field.css';
	import Tooltip from '../../tooltip.svelte';
	import { getInputFieldClasses, resolveInputSize } from '../lib';
	import InputFieldActions from './input-field-actions.svelte';
	import InputLabel from './input-label.svelte';
	import TypingPlaceholderOverlay from './typing-placeholder-overlay.svelte';

	type Props = {
		value?: string;
		sm?: boolean;
		md?: boolean;
		label?: string;
		hint?: string;
		error?: string;
		prefix?: Component;
		revealable?: boolean;
		copyable?: boolean;
		placeholders?: string[];
	} & Omit<HTMLInputAttributes, 'value' | 'prefix'>;

	let {
		class: className = '',
		value = $bindable(''),
		sm = false,
		md = false,
		placeholder,
		placeholders,
		label,
		hint,
		error,
		prefix,
		type = 'text',
		disabled = false,
		revealable = false,
		copyable = false,
		onfocus,
		onblur,
		...restProps
	}: Props = $props();

	const inputId = uuidv7();

	let revealed = $state(false);
	let focused = $state(false);

	const inputType = $derived(revealable && !revealed ? 'password' : type);
	const size = $derived(resolveInputSize(sm, md));
	const animatedPlaceholders = $derived(placeholders?.length ? placeholders : undefined);
	const showOverlay = $derived(Boolean(animatedPlaceholders) && !value && !focused);
	const classes = $derived(
		getInputFieldClasses({ size, prefix: Boolean(prefix), revealable, copyable }),
	);
</script>

<div class={['flex w-full flex-col gap-1.5', className].filter(Boolean).join(' ')}>
	{#if label}
		<InputLabel {label} {hint} forId={inputId} />
	{:else if hint}
		<div class="flex justify-end">
			<Tooltip content={hint} />
		</div>
	{/if}
	<div
		class={[
			'input-field-wrapper relative flex min-w-0 items-stretch',
			size === 'sm' && 'input-field-wrapper-sm',
		]
			.filter(Boolean)
			.join(' ')}
	>
		{#if prefix}
			{@const Icon = prefix}
			<span
				class={[
					'pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center text-foreground-lighter',
					classes.prefixIconClass,
				].join(' ')}
				aria-hidden="true"
			>
				<Icon />
			</span>
		{/if}
		{#if animatedPlaceholders}
			<TypingPlaceholderOverlay
				placeholders={animatedPlaceholders}
				visible={showOverlay}
				insetClass={classes.overlayInsetClass}
				textClass={classes.overlayTextClass}
			/>
		{/if}
		<input
			id={inputId}
			placeholder={animatedPlaceholders ? undefined : placeholder}
			type={inputType}
			{disabled}
			bind:value
			aria-invalid={error ? true : undefined}
			onfocus={(e) => {
				focused = true;
				onfocus?.(e);
			}}
			onblur={(e) => {
				focused = false;
				onblur?.(e);
			}}
			class={[
				'w-full min-w-0 rounded-md border bg-background-control font-sans transition-colors',
				classes.fieldPadding,
				'text-foreground-default placeholder:text-foreground-muted',
				'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
				error
					? 'border-destructive-default focus:border-destructive-default'
					: 'border-border-default hover:border-border-strong focus:border-border-strong',
			]
				.filter(Boolean)
				.join(' ')}
			{...restProps}
		/>
		<InputFieldActions
			value={value ?? ''}
			{revealable}
			{copyable}
			{revealed}
			disabled={Boolean(disabled)}
			actionButtonsClass={classes.actionButtonsClass}
			actionButtonClass={classes.actionButtonClass}
			actionIconClass={classes.actionIconClass}
			onToggleReveal={() => {
				revealed = !revealed;
			}}
		/>
	</div>
	{#if error}
		<p class="text-sm leading-body text-error" role="alert">{error}</p>
	{/if}
</div>
