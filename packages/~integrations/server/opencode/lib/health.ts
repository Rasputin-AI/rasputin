import { type OpenCodeConnection, requestJson } from './request';

export async function health(this: OpenCodeConnection) {
	return requestJson<{ healthy: boolean; version: string }>(this, '/global/health');
}
