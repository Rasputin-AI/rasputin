import { createConnectLink } from './lib/create-connect-link';
import { createConnectState } from './lib/create-connect-state';
import { createInvestigationSession } from './lib/create-investigation-session';
import { deleteConnectedAccount } from './lib/delete-connected-account';
import { getVerifiedConnection } from './lib/get-verified-connection';
import { initComposioClient } from './lib/init-composio-client';
import { listToolkitTools } from './lib/list-toolkit-tools';
import { findInvestigationToolkit, listToolkits } from './lib/list-toolkits';
import { parseConnectState } from './lib/parse-connect-state';

export { UnknownToolkitError } from './lib/unknown-toolkit-error';

export class Composio {
	static init = initComposioClient;
	static createInvestigationSession = createInvestigationSession;
	static listToolkits = listToolkits;
	static findInvestigationToolkit = findInvestigationToolkit;
	static listToolkitTools = listToolkitTools;
	static createConnectState = createConnectState;
	static parseConnectState = parseConnectState;
	static createConnectLink = createConnectLink;
	static getVerifiedConnection = getVerifiedConnection;
	static deleteConnectedAccount = deleteConnectedAccount;
}

await Composio.init();
