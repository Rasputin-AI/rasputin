const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
	month: 'short',
	day: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
});

export const formatFunctionHistoryWindow = (from: Date | string, to: Date | string): string =>
	dateTimeFormat.formatRange(new Date(from), new Date(to));

export const formatFunctionDeploymentTime = (date: Date | string): string =>
	dateTimeFormat.format(new Date(date));
