import { OpenCodeClient } from '../opencode-client';
import { getServerPassword } from './get-server-password';

export const createClient = async (machineId: string, serverUrl: string) =>
	new OpenCodeClient(serverUrl, await getServerPassword(machineId));
