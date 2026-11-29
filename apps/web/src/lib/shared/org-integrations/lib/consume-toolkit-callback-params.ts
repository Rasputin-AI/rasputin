type ToolkitCallbackResult = { kind: 'connected' } | { kind: 'error'; message: string };

export const consumeToolkitCallbackParams = (url: URL): ToolkitCallbackResult | null => {
	const toolkit = url.searchParams.get('toolkit');
	if (!toolkit) return null;

	const result: ToolkitCallbackResult =
		toolkit === 'connected'
			? { kind: 'connected' }
			: {
					kind: 'error',
					message: url.searchParams.get('toolkit_error') ?? 'Failed to connect toolkit',
				};

	url.searchParams.delete('toolkit');
	url.searchParams.delete('toolkit_error');
	return result;
};
