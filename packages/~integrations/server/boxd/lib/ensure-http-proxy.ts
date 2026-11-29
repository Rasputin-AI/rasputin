import { SANDBOX_MACHINE_READY_TIMEOUT_MS } from '~core/constants';
import { sleep } from '~utils/async';
import { getBoxdSdk } from './init-boxd-client';

export const ensureHttpProxy = async (
	machineId: string,
	name: string,
	port: number,
): Promise<string> => {
	const existing = (await getBoxdSdk().machines.proxies.list(machineId)).find(
		(proxy) => proxy.name === name,
	);

	if (existing) {
		if (existing.port !== port) {
			await getBoxdSdk().machines.proxies.setPort(machineId, port, { name });
		}

		return `https://${existing.domain}`;
	}

	await getBoxdSdk().machines.proxies.create(machineId, name, port);
	const deadline = Date.now() + SANDBOX_MACHINE_READY_TIMEOUT_MS;

	while (Date.now() < deadline) {
		const proxy = (await getBoxdSdk().machines.proxies.list(machineId)).find(
			(entry) => entry.name === name,
		);

		if (proxy) return `https://${proxy.domain}`;

		await sleep(0.5);
	}

	throw new Error(`Boxd proxy ${name} was not created`);
};
