import { createTypeSafeAi } from '@ai-sdk/typesafe-ai';
import { JEV_LLM } from '~core/constants';
import env from '~env';

type TypeSafeEvaluationModel = ReturnType<ReturnType<typeof createTypeSafeAi>['evaluationModel']>;

let evaluationModel: TypeSafeEvaluationModel | undefined;

export const initTypeSafeAiClient = async (): Promise<void> => {
	const apiKey = env.typesafeAi.API_KEY;
	if (!apiKey) throw new Error('TYPESAFE_AI_API_KEY is not set');

	evaluationModel = createTypeSafeAi({ apiKey }).evaluationModel(JEV_LLM.modelId);
};

export const getTypeSafeEvaluationModel = (): TypeSafeEvaluationModel => {
	if (!evaluationModel) throw new Error('TypeSafeAi is not initialized');
	return evaluationModel;
};
