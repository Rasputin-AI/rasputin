/**
 * Generic Error with no code — stack alone may not carry enough identity.
 * ⚠️ FINGERPRINT IDENTITY LOCKSTEP — byte-identical to
 * `core/src/suppression/identity-needs-message-template.ts` in rasputin-javascript-sdk.
 */
export const identityNeedsMessageTemplate = (
	type: string,
	code: string | null | undefined,
): boolean => {
	if (code != null && code !== '') return false;
	return type === 'Error';
};
