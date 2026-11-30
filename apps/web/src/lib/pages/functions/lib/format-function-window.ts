const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
	month: 'short',
	day: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
});

const formatFunctionHistoryAxisTime = (date: Date | string, bucketMinutes: number): string => {
	const value = new Date(date);

	if (bucketMinutes === 1440) {
		return value.toLocaleDateString(undefined, {
			month: 'short',
			day: 'numeric',
			timeZone: 'UTC',
		});
	}

	return bucketMinutes >= 60
		? value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
		: value.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
};

export const formatFunctionHistoryWindow = (from: Date | string, to: Date | string): string =>
	dateTimeFormat.formatRange(new Date(from), new Date(to));

export const formatFunctionDeploymentTime = (date: Date | string): string =>
	new Date(date).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

export const formatFunctionHistoryAxisTimeTick = (
	date: Date | string,
	bucketMinutes: number,
	origin?: Date,
): string => {
	if (origin && new Date(date).getTime() === origin.getTime()) return '';
	return formatFunctionHistoryAxisTime(date, bucketMinutes);
};
