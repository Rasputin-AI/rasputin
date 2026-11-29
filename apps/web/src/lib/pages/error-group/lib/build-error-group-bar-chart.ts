import {
	addUtcDays,
	formatUtcRelativeDayPhrase,
	formatUtcShortDate,
	isUtcSameDay,
	startOfUtcDay,
	utcDayKey,
} from '~utils/date';

const BAR_CHART_DAYS = 30;
const GHOST_BAR_HEIGHT = 1;

type ErrorGroupBarChartShade = 'ghost' | 'error';

type ErrorGroupBarChartDay = {
	date: Date;
	value: number;
	barHeight: number;
	shade: ErrorGroupBarChartShade;
	tooltip: string;
};

export type ErrorGroupBarChart = {
	values: ErrorGroupBarChartDay[];
	startLabel: string;
	middleLabel: string;
	endLabel: string;
};

const formatAxisEndLabel = (date: Date, now: Date): string => {
	if (isUtcSameDay(date, now)) return 'Today';
	return formatUtcShortDate(date);
};

const formatBarTooltip = (date: Date, count: number, now: Date): string => {
	const when = formatUtcRelativeDayPhrase(date, now);
	if (count === 0) return `No errors ${when}`;
	if (count === 1) return `1 error ${when}`;
	return `${count} errors ${when}`;
};

export const buildErrorGroupBarChart = (
	dailyCounts: Record<string, number>,
	now: Date = new Date(),
): ErrorGroupBarChart => {
	const today = startOfUtcDay(now);
	const values: ErrorGroupBarChartDay[] = [];

	for (let offset = BAR_CHART_DAYS - 1; offset >= 0; offset -= 1) {
		const date = addUtcDays(today, -offset);
		const count = dailyCounts[utcDayKey(date)] ?? 0;
		values.push({
			date,
			value: count,
			barHeight: count > 0 ? count : GHOST_BAR_HEIGHT,
			shade: count > 0 ? 'error' : 'ghost',
			tooltip: formatBarTooltip(date, count, now),
		});
	}

	const start = values[0];
	const end = values[values.length - 1];
	const middle = values[Math.floor((values.length - 1) / 2)];

	return {
		values,
		startLabel: start ? formatUtcShortDate(start.date) : '',
		middleLabel: middle ? formatUtcShortDate(middle.date) : '',
		endLabel: end ? formatAxisEndLabel(end.date, now) : '',
	};
};
