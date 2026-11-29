export const toLogError = (error: unknown) => {
	return error instanceof Error ? { message: error.message, stack: error.stack } : error;
};
