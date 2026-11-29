import { describe, expect, test } from 'bun:test';
import type { StackFrame } from '~db/schemas';
import { displayCulpritFromFrames } from '../display-culprit-from-frames';

describe('displayCulpritFromFrames', () => {
	test('uses the remapped in-app throw frame path and resolved name', () => {
		const throwFrame: StackFrame = {
			filename: 'src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
			function: 'submitCreateRecipientForm',
			lineno: 28,
			in_app: true,
			source: {
				packageRelativePath: 'src/lib/pages/recipients/lib/submit-create-recipient-form.ts',
				line: 28,
			},
		};
		expect(
			displayCulpritFromFrames([
				throwFrame,
				{
					filename: 'src/lib/pages/recipients/ui/create-recipient-form.svelte',
					function: 'HTMLFormElement.B',
					lineno: 40,
					in_app: true,
					source: {
						packageRelativePath: 'src/lib/pages/recipients/ui/create-recipient-form.svelte',
						line: 40,
					},
				},
			]),
		).toBe(
			'src/lib/pages/recipients/lib/submit-create-recipient-form.ts:submitCreateRecipientForm',
		);
	});

	test('falls back to the generated client frame when remap did not run', () => {
		expect(
			displayCulpritFromFrames([
				{
					filename: 'https://app.example/_app/immutable/chunks/olXQzQOK.js',
					function: 'ur',
					lineno: 1,
					in_app: true,
				},
			]),
		).toBe('olXQzQOK.js:ur');
	});
});
