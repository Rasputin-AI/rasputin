import { createHash } from 'node:crypto';

export const groupingDescriptionHash = (description: string): string => {
	return createHash('sha256').update(description).digest('hex');
};
