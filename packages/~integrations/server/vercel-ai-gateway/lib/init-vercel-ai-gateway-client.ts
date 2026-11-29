import env from '~env';

export const initVercelAiGatewayClient = async (): Promise<void> => {
	const key = env.vercel.AI_GATEWAY_API_KEY;
	if (!key) throw new Error('AI_GATEWAY_API_KEY is not set');

	process.env.AI_GATEWAY_API_KEY = key;
};
