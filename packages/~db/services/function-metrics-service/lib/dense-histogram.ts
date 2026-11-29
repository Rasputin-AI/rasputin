export const denseHistogram = (
	cells: readonly (readonly [number, number])[],
	bucketCount: number,
): bigint[] => {
	if (cells.length === 0) return [];

	const histogram = Array.from({ length: bucketCount }, () => 0n);
	for (const [index, count] of cells) {
		histogram[index] = BigInt(count);
	}

	return histogram;
};
