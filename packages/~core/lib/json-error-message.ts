export const jsonErrorMessage = (message: string): { compact: string; pretty: string } | null => {
	const trimmed = message.trim();
	if (trimmed[0] !== '{' && trimmed[0] !== '[') return null;

	try {
		const parsed: unknown = JSON.parse(trimmed);
		if (parsed === null || typeof parsed !== 'object') return null;
		return {
			compact: JSON.stringify(parsed),
			pretty: JSON.stringify(parsed, null, 2),
		};
	} catch {
		return { compact: trimmed, pretty: trimmed };
	}
};
