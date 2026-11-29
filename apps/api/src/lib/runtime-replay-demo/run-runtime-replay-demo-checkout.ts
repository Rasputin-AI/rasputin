import { addDemoValues } from './add-demo-values';
import { fetchDemoWallets } from './fetch-demo-wallets';
import { processDemoWallet } from './process-demo-wallet';

const ALLOWED_CHECKOUT_TOTAL = 250;

export const runRuntimeReplayDemoCheckout = async (input: { organizationId: string }) => {
	const { organizationId } = input;

	const companyWallets = await fetchDemoWallets(organizationId);
	const processedWallets = [];
	for (const wallet of companyWallets) {
		processedWallets.push(await processDemoWallet(wallet));
	}

	const walletTotal = processedWallets.reduce((sum, wallet) => sum + wallet.processedBalance, 0);
	const taxAdjustment = addDemoValues(1, 2);
	const finalTotal = walletTotal + taxAdjustment;

	if (finalTotal <= ALLOWED_CHECKOUT_TOTAL) return { finalTotal };

	throw new Error(
		`Runtime replay demo checkout rejected: finalTotal=${finalTotal} (walletTotal=${walletTotal}, taxAdjustment=${taxAdjustment}) exceeds allowedTotal=${ALLOWED_CHECKOUT_TOTAL} for organization ${organizationId}`,
	);
};
