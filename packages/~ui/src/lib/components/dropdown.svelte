<script lang="ts">
	import { uuidv7 } from 'uuidv7';
	import { CheckSvg, ChevronDownSvg } from '../assets';
	import InputLabel from './input/ui/input-label.svelte';
	import Popup from './popup.svelte';
	import Tooltip from './tooltip.svelte';

	export type DropdownOption<T extends string = string> = {
		value: T;
		label: string;
	};

	type Props<T extends string = string> = {
		value?: T | null;
		options: DropdownOption<T>[];
		label?: string;
		prefix?: string;
		hint?: string;
		placeholder?: string;
		error?: string;
		disabled?: boolean;
		sm?: boolean;
		class?: string;
	};

	let {
		value = $bindable(null),
		options,
		label,
		prefix,
		hint,
		placeholder = 'Select…',
		error,
		disabled = false,
		sm = false,
		class: className = '',
	}: Props = $props();

	const fieldId = uuidv7();

	let open = $state(false);
	let anchorEl = $state<HTMLDivElement>();
	let buttonEl = $state<HTMLButtonElement>();

	const anchorWidth = $derived(open && buttonEl ? buttonEl.offsetWidth : 0);

	const selectedOption = $derived(options.find((option) => option.value === value));
	const displayLabel = $derived(
		selectedOption ? `${prefix ? `${prefix} · ` : ''}${selectedOption.label}` : placeholder,
	);
	const hasValue = $derived(value != null);

	const fieldPadding = $derived(sm ? 'py-1 pl-2.5 pr-8 text-xs' : 'py-2 pl-3 pr-9 text-sm');

	function select(nextValue: typeof value) {
		value = nextValue;
		open = false;
	}
</script>

<div class={['flex w-full flex-col gap-1.5', className].filter(Boolean).join(' ')}>
	<div bind:this={anchorEl} class="flex w-full flex-col gap-1.5">
		{#if label}
			<InputLabel {label} {hint} forId={fieldId} />
		{:else if hint}
			<div class="flex justify-end">
				<Tooltip content={hint} />
			</div>
		{/if}

		<div class="relative flex min-w-0 items-stretch">
			<button
				bind:this={buttonEl}
				id={fieldId}
				type="button"
				{disabled}
				onclick={() => (open = !open)}
				aria-haspopup="listbox"
				aria-expanded={open}
				class={[
					'flex w-full min-w-0 items-center rounded-md border bg-background-control text-left font-sans transition-colors',
					fieldPadding,
					'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
					error
						? 'border-destructive-default focus:border-destructive-default'
						: 'border-border-default hover:border-border-strong focus:border-border-strong'
				]
					.filter(Boolean)
					.join(' ')}
			>
				<span
					class={[
						'min-w-0 flex-1 truncate',
						hasValue ? 'text-foreground-default' : 'text-foreground-muted'
					].join(' ')}
				>
					{displayLabel}
				</span>
				<span
					class={[
						'pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center text-foreground-lighter',
						sm ? 'right-2.5' : 'right-3'
					].join(' ')}
					aria-hidden="true"
				>
					<ChevronDownSvg class={sm ? 'size-4 shrink-0' : 'size-5 shrink-0'} />
				</span>
			</button>
		</div>
	</div>

	{#if error}
		<p class="text-sm leading-body text-error" role="alert">
			{error}
		</p>
	{/if}
</div>

<Popup
	open={open && !!anchorEl}
	anchor={anchorEl}
	onClose={() => (open = false)}
	align="start"
	side="bottom"
	class="p-1"
>
	<div role="listbox" aria-label={label ?? prefix} style:min-width="{anchorWidth}px">
		<div class="flex flex-col gap-0.5 max-h-50 overflow-y-auto">
			{#each options as option (option.value)}
				<button
					type="button"
					role="option"
					aria-selected={value === option.value}
					onclick={() => select(option.value)}
					class={[
						'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
						value === option.value
							? 'bg-background-alternative-200 font-medium text-foreground-default'
							: 'text-foreground-light hover:bg-background-overlay-hover hover:text-foreground-default'
					].join(' ')}
				>
					<span class="flex-1">{option.label}</span>
					{#if value === option.value}
						<CheckSvg class="size-4 shrink-0" />
					{/if}
				</button>
			{/each}
		</div>
	</div>
</Popup>
