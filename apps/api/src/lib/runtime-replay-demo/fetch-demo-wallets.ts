export type DemoWallet = {
	id: string;
	balanceUnits: number;
};

export const fetchDemoWallets = async (organizationId: string): Promise<DemoWallet[]> => {
	await Promise.resolve();
	return [
		{ id: `${organizationId}_w1`, balanceUnits: 100 },
		{ id: `${organizationId}_w2`, balanceUnits: 100 },
		{ id: `${organizationId}_w3`, balanceUnits: 100 },
	];
};
