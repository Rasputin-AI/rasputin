const YEAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export type SpendWindow = {
	from: Date;
	to: Date;
};

export const parseMonthWindow = (yearMonth: string): SpendWindow => {
	const match = YEAR_MONTH_PATTERN.exec(yearMonth);
	if (!match) {
		throw new Error(`Invalid month "${yearMonth}". Expected YYYY-MM.`);
	}

	const year = Number(match[1]);
	const month = Number(match[2]);
	if (month < 1 || month > 12) {
		throw new Error(`Invalid month "${yearMonth}". Month must be 01–12.`);
	}

	return {
		from: new Date(Date.UTC(year, month - 1, 1)),
		to: new Date(Date.UTC(year, month, 1)),
	};
};
