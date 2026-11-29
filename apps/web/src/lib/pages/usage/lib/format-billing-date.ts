import dayjs from 'dayjs';

export const formatBillingDate = (value: Date | string | null): string | null => {
	if (!value) return null;
	return dayjs(value).format('MMM D, YYYY');
};

export const daysUntil = (value: Date | string | null): number | null => {
	if (!value) return null;
	return Math.max(0, dayjs(value).startOf('day').diff(dayjs().startOf('day'), 'day'));
};
