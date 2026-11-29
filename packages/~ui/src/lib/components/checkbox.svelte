<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { uuidv7 } from 'uuidv7';
	import { CheckSvg } from '../assets';

	type Props = {
		checked?: boolean;
		label?: string;
		disabled?: boolean;
		class?: string;
		labelClass?: string;
	} & Omit<HTMLInputAttributes, 'type' | 'checked'>;

	let {
		checked = $bindable(false),
		label,
		disabled = false,
		class: className = '',
		labelClass = 'text-sm text-foreground-light',
		id,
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
			type="checkbox"
			class="peer sr-only"
			{checked}
			{disabled}
			onchange={(event) => {
				checked = event.currentTarget.checked;
				onchange?.(event);
			}}
			{...restProps}
		/>
		<span
			aria-hidden="true"
			class={[
				'pointer-events-none absolute inset-0 flex items-center justify-center rounded border transition-colors',
				'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-200',
				'peer-checked:border-brand-400 peer-checked:bg-brand-500 peer-checked:text-white',
				'border-border-strong bg-background-control text-transparent'
			].join(' ')}
		>
			<CheckSvg />
		</span>
	</span>

	{#if label}
		<span class={labelClass}>{label}</span>
	{/if}
</label>
