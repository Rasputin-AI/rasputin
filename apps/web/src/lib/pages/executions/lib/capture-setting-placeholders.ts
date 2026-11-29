import { EXECUTION_RECORDER_SETTING_DEFAULTS } from '~core/constants';

export type CaptureSettingPlaceholders = {
	maxDepth: string;
	maxObjectKeys: string;
	maxArrayElements: string;
	maxStringLength: string;
	maxSerializedValueBytes: string;
	maxCapturedCallsPerFunction: string;
	maxExecutionHoldMs: string;
	excludeSources: string;
	redactKeys: string;
};

export const captureSettingPlaceholders = (): CaptureSettingPlaceholders => ({
	maxDepth: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxDepth),
	maxObjectKeys: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxObjectKeys),
	maxArrayElements: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxArrayElements),
	maxStringLength: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxStringLength),
	maxSerializedValueBytes: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxSerializedValueBytes),
	maxCapturedCallsPerFunction: String(
		EXECUTION_RECORDER_SETTING_DEFAULTS.maxCapturedCallsPerFunction,
	),
	maxExecutionHoldMs: String(EXECUTION_RECORDER_SETTING_DEFAULTS.maxExecutionHoldMs),
	excludeSources: '',
	redactKeys: '',
});
