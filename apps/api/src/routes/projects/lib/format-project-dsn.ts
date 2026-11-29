import { API_ORIGIN } from '~core/origin';

export const formatProjectDsn = (publicKey: string, projectId: string): string => {
	const origin = new URL(API_ORIGIN);
	return `${origin.protocol}//${publicKey}@${origin.host}/${projectId}`;
};
