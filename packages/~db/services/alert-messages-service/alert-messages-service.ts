import { getErrorAlert } from './lib/get-error-alert';
import { getInvestigationResult } from './lib/get-investigation-result';
import { updateErrorAlertBody } from './lib/update-error-alert-body';
import { upsertErrorAlert } from './lib/upsert-error-alert';
import { upsertInvestigationResult } from './lib/upsert-investigation-result';

export class AlertMessages {
	static getErrorAlert = getErrorAlert;
	static getInvestigationResult = getInvestigationResult;
	static upsertErrorAlert = upsertErrorAlert;
	static upsertInvestigationResult = upsertInvestigationResult;
	static updateErrorAlertBody = updateErrorAlertBody;
}
