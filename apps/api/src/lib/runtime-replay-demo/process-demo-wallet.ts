import type { DemoWallet } from './fetch-demo-wallets';

export type ProcessedDemoWallet = {
	id: string;
	processedBalance: number;
};

export const processDemoWallet = async (wallet: DemoWallet): Promise<ProcessedDemoWallet> => {
	await Promise.resolve();
	return { id: wallet.id, processedBalance: wallet.balanceUnits * 2 };
};
