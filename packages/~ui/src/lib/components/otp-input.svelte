<script lang="ts">
	import { uuidv7 } from 'uuidv7';

	type Props = {
		value?: string;
		length?: number;
		disabled?: boolean;
		error?: string;
		autofocus?: boolean;
		oncomplete?: () => void;
		class?: string;
	};

	let {
		value = $bindable(''),
		length = 6,
		disabled = false,
		error,
		autofocus = true,
		oncomplete,
		class: className = '',
	}: Props = $props();

	const labelId = uuidv7();
	let inputs = $state<(HTMLInputElement | undefined)[]>([]);

	const digits = $derived.by(() => {
		const chars = value.replace(/\D/g, '').slice(0, length).split('');
		while (chars.length < length) chars.push('');
		return chars;
	});

	const focusInput = (index: number) => {
		inputs[index]?.focus();
		inputs[index]?.select();
	};

	const setValueFromDigits = (chars: string[]) => {
		const next = chars.join('').slice(0, length);
		const wasComplete = value.length === length;
		value = next;

		const nowComplete = next.length === length && chars.every((char) => char !== '');
		if (nowComplete && !wasComplete) {
			oncomplete?.();
		}
	};

	const handleDigitInput = (index: number, event: Event) => {
		if (disabled) return;

		const input = event.currentTarget as HTMLInputElement;
		const digit = input.value.replace(/\D/g, '').slice(-1);
		const chars = [...digits];

		chars[index] = digit;
		input.value = digit;
		setValueFromDigits(chars);

		if (digit && index < length - 1) {
			focusInput(index + 1);
		}
	};

	const handleKeydown = (index: number, event: KeyboardEvent) => {
		if (disabled) return;

		if (event.key === 'Backspace') {
			if (digits[index]) {
				const chars = [...digits];
				chars[index] = '';
				setValueFromDigits(chars);
				return;
			}

			if (index > 0) {
				event.preventDefault();
				const chars = [...digits];
				chars[index - 1] = '';
				setValueFromDigits(chars);
				focusInput(index - 1);
			}

			return;
		}

		if (event.key === 'ArrowLeft' && index > 0) {
			event.preventDefault();
			focusInput(index - 1);
			return;
		}

		if (event.key === 'ArrowRight' && index < length - 1) {
			event.preventDefault();
			focusInput(index + 1);
		}
	};

	const handlePaste = (event: ClipboardEvent) => {
		if (disabled) return;

		event.preventDefault();
		const pasted = event.clipboardData?.getData('text').replace(/\D/g, '').slice(0, length) ?? '';
		if (!pasted) return;

		const chars = Array.from({ length }, () => '');
		for (let i = 0; i < pasted.length; i++) {
			chars[i] = pasted[i]!;
		}

		setValueFromDigits(chars);
		focusInput(Math.min(pasted.length, length - 1));
	};

	const handleAutofill = (event: Event) => {
		if (disabled) return;

		const input = event.currentTarget as HTMLInputElement;
		const code = input.value.replace(/\D/g, '').slice(0, length);
		if (!code) return;

		const chars = Array.from({ length }, () => '');
		for (let i = 0; i < code.length; i++) {
			chars[i] = code[i]!;
		}

		setValueFromDigits(chars);
		input.value = '';
	};

	const registerInput = (index: number) => (node: HTMLInputElement) => {
		inputs[index] = node;

		if (index === 0 && autofocus) {
			queueMicrotask(() => node.focus());
		}

		return () => {
			inputs[index] = undefined;
		};
	};
</script>

<div class={['flex w-full flex-col items-center gap-2', className].filter(Boolean).join(' ')}>
	<span id={labelId} class="sr-only">Verification code</span>

	<input
		type="text"
		inputmode="numeric"
		autocomplete="one-time-code"
		{disabled}
		class="pointer-events-none absolute h-px w-px opacity-0"
		tabindex="-1"
		aria-hidden="true"
		oninput={handleAutofill}
	/>

	<div role="group" aria-labelledby={labelId} class="flex justify-center gap-2">
		{#each Array.from({ length }, (_, index) => index) as index (index)}
			<input
				{@attach registerInput(index)}
				type="text"
				inputmode="numeric"
				pattern="[0-9]*"
				maxlength="1"
				value={digits[index]}
				{disabled}
				autocomplete={index === 0 ? 'one-time-code' : 'off'}
				aria-label="Digit {index + 1} of {length}"
				aria-invalid={error ? true : undefined}
				class={[
					'size-11 rounded-md border bg-background-control text-center text-lg font-semibold tabular-nums text-foreground-default transition-colors',
					'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
					error
						? 'border-destructive-default focus:border-destructive-default'
						: 'border-border-default hover:border-border-strong focus:border-border-strong'
				]
					.filter(Boolean)
					.join(' ')}
				oninput={(event) => handleDigitInput(index, event)}
				onkeydown={(event) => handleKeydown(index, event)}
				onpaste={handlePaste}
			/>
		{/each}
	</div>

	{#if error}
		<p class="text-center text-sm leading-body text-destructive-default" role="alert">{error}</p>
	{/if}
</div>
