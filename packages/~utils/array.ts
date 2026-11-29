export const chunk = <T>(items: T[], size: number): T[][] => {
	const chunks: T[][] = [];
	for (let index = 0; index < items.length; index += size) {
		chunks.push(items.slice(index, index + size));
	}
	return chunks;
};

export const unique = (values: string[]): string[] => {
	return [...new Set(values)];
};

export const uniqueSorted = (values: string[]): string[] => {
	return unique(values).sort((a, b) => a.localeCompare(b));
};
