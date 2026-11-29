import type { InvestigationSessionStatus } from '~core/data-types';
import { type OpenCodeConnection, requestJson } from './request';

export async function getStatuses(this: OpenCodeConnection) {
	return requestJson<Record<string, InvestigationSessionStatus>>(this, '/session/status');
}
