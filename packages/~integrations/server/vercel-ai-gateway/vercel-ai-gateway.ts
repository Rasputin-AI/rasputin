import { converse } from './lib/converse';
import { embedText } from './lib/embed';
import { initVercelAiGatewayClient } from './lib/init-vercel-ai-gateway-client';

export class VercelAiGateway {
	static init = initVercelAiGatewayClient;
	static converse = converse;
	static embed = embedText;
}

await VercelAiGateway.init();
