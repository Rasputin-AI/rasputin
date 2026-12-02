import dayjs from 'dayjs';

const getOrdinalSuffix = (day: number): string => {
	if (day >= 11 && day <= 13) return 'th';

	switch (day % 10) {
		case 1:
			return 'st';
		case 2:
			return 'nd';
		case 3:
			return 'rd';
		default:
			return 'th';
	}
};

export const toIsoString = (value: string | Date): string => {
	return value instanceof Date ? value.toISOString() : value;
};

export const formatCreatedOnLabel = (date: Date | string): string => {
	const created = dayjs(date);
	const day = created.date();

	return `Created on ${created.format('MMMM')} ${day}${getOrdinalSuffix(day)}`;
};

export const formatCompactDateTime = (date: Date | string): string => {
	const value = new Date(date);
	const day = value.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
	const time = value.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
	return `${day} · ${time}`;
};

export const formatRelativeCompactTime = (value: Date | string): string => {
	const timestamp = dayjs(value);
	const minutes = dayjs().diff(timestamp, 'minute');

	if (minutes < 1) return 'now';
	if (minutes < 60) return `${minutes}m`;

	const hours = dayjs().diff(timestamp, 'hour');
	if (hours < 24) return `${hours}h`;

	const days = dayjs().diff(timestamp, 'day');
	if (days < 7) return `${days}d`;

	return timestamp.format('MMM D');
};

export const coerceDate = (value: unknown): Date | null => {
	if (value == null) {
		return null;
	}

	if (value instanceof Date) {
		return value;
	}

	const parsed = new Date(String(value));
	return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const unixDate = (seconds: number | null | undefined): Date | null =>
	seconds == null ? null : new Date(seconds * 1000);

export const utcDayKey = (at: Date): string => at.toISOString().slice(0, 10);

export const startOfUtcDay = (at: Date): Date => {
	return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()));
};

export const utcMonthStart = (now: Date) =>
	new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

export const utcMonthEnd = (now: Date) =>
	new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

export const addUtcDays = (at: Date, days: number): Date => {
	const next = new Date(at);
	next.setUTCDate(next.getUTCDate() + days);
	return next;
};

export const isUtcSameDay = (a: Date, b: Date): boolean => utcDayKey(a) === utcDayKey(b);

export const formatUtcShortDate = (date: Date): string => {
	return date.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC',
	});
};

export const formatUtcRelativeDayPhrase = (date: Date, now: Date): string => {
	const today = startOfUtcDay(now);
	if (isUtcSameDay(date, now)) return 'today';
	if (isUtcSameDay(date, addUtcDays(today, -1))) return 'yesterday';

	const label = date.toLocaleDateString('en-US', {
		weekday: 'long',
		month: 'long',
		day: 'numeric',
		timeZone: 'UTC',
	});

	return `on ${label}`;
};

export const formatRelativeTimeAgo = (date: Date | string, prefix: string): string => {
	const created = dayjs(date);
	const now = dayjs();
	const totalHours = now.diff(created, 'hour');
	const days = Math.floor(totalHours / 24);
	const hours = totalHours % 24;

	const pluralize = (count: number, singular: string, plural: string) => {
		return count === 1 ? singular : plural;
	};

	if (days > 0 && hours > 0) {
		return `${prefix} ${days} ${pluralize(days, 'day', 'days')} and ${hours} ${pluralize(hours, 'hour', 'hours')} ago`;
	}

	if (days > 0) {
		return `${prefix} ${days} ${pluralize(days, 'day', 'days')} ago`;
	}

	if (hours > 0) {
		return `${prefix} ${hours} ${pluralize(hours, 'hour', 'hours')} ago`;
	}

	const minutes = now.diff(created, 'minute');
	if (minutes > 0) {
		return `${prefix} ${minutes} ${pluralize(minutes, 'minute', 'minutes')} ago`;
	}

	return `${prefix} just now`;
};

export const compareNewestFirst =
	<K extends string>(field: K) =>
	(a: Record<K, Date> & { id: string }, b: Record<K, Date> & { id: string }): number => {
		const byTime = b[field].getTime() - a[field].getTime();
		if (byTime !== 0) return byTime;
		return b.id.localeCompare(a.id);
	};
