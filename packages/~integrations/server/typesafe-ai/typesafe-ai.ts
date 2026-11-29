import { evaluate } from './lib/evaluate';
import { initTypeSafeAiClient } from './lib/init-typesafe-ai-client';

export class TypeSafeAi {
	static init = initTypeSafeAiClient;
	static evaluate = evaluate;
}

await TypeSafeAi.init();
