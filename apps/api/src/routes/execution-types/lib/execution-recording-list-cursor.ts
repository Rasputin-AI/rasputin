export type ExecutionRecordingListCursor = {
	createdAt: Date;
	id: string;
};

export const encodeExecutionRecordingListCursor = (cursor: ExecutionRecordingListCursor): string =>
	Buffer.from(`${cursor.createdAt.toISOString()}\t${cursor.id}`).toString('base64url');

export const decodeExecutionRecordingListCursor = (
	cursor: string,
): ExecutionRecordingListCursor | null => {
	const decoded = Buffer.from(cursor, 'base64url').toString('utf8');
	const separator = decoded.indexOf('\t');
	if (separator <= 0 || separator === decoded.length - 1) return null;

	const createdAt = new Date(decoded.slice(0, separator));
	const id = decoded.slice(separator + 1);
	if (Number.isNaN(createdAt.getTime()) || id.length === 0) return null;

	return { createdAt, id };
};
