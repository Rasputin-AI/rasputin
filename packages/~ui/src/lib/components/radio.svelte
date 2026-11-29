<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { uuidv7 } from 'uuidv7';

	type Props = {
		group?: string;
		value: string;
		label?: string;
		disabled?: boolean;
		class?: string;
		labelClass?: string;
	} & Omit<HTMLInputAttributes, 'type' | 'value' | 'checked'>;

	let {
		group = $bindable(''),
		value,
		label,
		disabled = false,
		class: className = '',
		labelClass = 'text-sm text-foreground-light',
		id,
		name,
		onchange,
		...restProps
	}: Props = $props();

	const fallbackId = uuidv7();
	const inputId = $derived(id ?? fallbackId);
</script>

<label
	for={inputId}
	class={[
		'inline-flex cursor-pointer items-center gap-2.5',
		disabled && 'cursor-not-allowed opacity-50',
		className
	]
		.filter(Boolean)
		.join(' ')}
>
	<span class="relative inline-flex size-5 shrink-0">
		<input
			id={inputId}
			type="radio"
			class="peer sr-only"
			{value}
			{name}
			{disabled}
			bind:group
			onchange={(event) => {
				onchange?.(event);
			}}
			{...restProps}
		/>
		<span
			aria-hidden="true"
			class={[
				'pointer-events-none absolute inset-0 rounded-full border transition-colors',
				'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-200',
				'peer-checked:border-brand-400 peer-checked:bg-brand-500',
				'border-border-strong bg-background-control'
			].join(' ')}
		></span>
		<span
			aria-hidden="true"
			class={[
				'pointer-events-none absolute inset-0 m-auto size-2 rounded-full bg-white opacity-0 transition-opacity',
				'peer-checked:opacity-100'
			].join(' ')}
		></span>
	</span>

	{#if label}
		<span class={labelClass}>{label}</span>
	{/if}
</label>
