import type { FunctionDetail, FunctionListItem, FunctionListRange } from '~core/data-types';
import type { Environment } from '~db/schemas/schema-primitives';
import { fetchFunctionDetail } from './fetch-function-detail';
import { fetchFunctionSourceLocation } from './fetch-function-source-location';

type FunctionInspectorInput = {
	projectId: string;
	item: FunctionListItem | null;
	environment: Environment;
	range: FunctionListRange;
	from?: string;
	to?: string;
	executionTypeId?: string;
};

export const createFunctionInspectorData = (getInput: () => FunctionInspectorInput) => {
	let detail = $state<FunctionDetail | null>(null);
	let loading = $state(false);
	let errorMessage = $state<string | null>(null);
	let retry = $state(0);
	let selectedExecutionId = $state<string | null>(null);
	let scopedDetail = $state<FunctionDetail | null>(null);
	let scopedLoading = $state(false);
	let scopedError = $state<string | null>(null);
	let scopedRetry = $state(0);
	let sourcePath = $state<string | null>(null);
	let sourceKey = '';

	$effect(() => {
		const generation = retry;
		void generation;
		const { projectId, item, environment, range, from, to, executionTypeId } = getInput();

		selectedExecutionId = executionTypeId ?? null;
		scopedDetail = null;
		scopedError = null;
		scopedLoading = false;

		if (!item) {
			detail = null;
			loading = false;
			errorMessage = null;
			return;
		}

		let cancelled = false;
		loading = true;
		detail = null;
		errorMessage = null;

		void fetchFunctionDetail(projectId, item.logical_key, {
			environment,
			range,
			release: item.release ?? undefined,
			executionTypeId,
			to,
			from,
		})
			.then((payload) => {
				if (!cancelled) detail = payload;
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					errorMessage = error instanceof Error ? error.message : 'Failed to load function';
				}
			})
			.finally(() => {
				if (!cancelled) loading = false;
			});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		const generation = scopedRetry;
		void generation;
		const current = detail;
		const executionId = selectedExecutionId;
		scopedDetail = null;
		scopedError = null;
		scopedLoading = false;

		if (!current || !executionId || current.execution_type_id === executionId) return;

		const { projectId, environment, range } = getInput();
		let cancelled = false;
		scopedLoading = true;

		void fetchFunctionDetail(projectId, current.function.logical_key, {
			environment,
			range,
			executionTypeId: executionId,
			release:
				current.function.identity_kind === 'release_scoped' ? current.source_release : undefined,
			to: new Date(current.to).toISOString(),
			from: new Date(current.from).toISOString(),
		})
			.then((payload) => {
				if (!cancelled) scopedDetail = payload;
			})
			.catch((error: unknown) => {
				if (!cancelled) {
					scopedError = error instanceof Error ? error.message : 'Failed to load metrics';
				}
			})
			.finally(() => {
				if (!cancelled) scopedLoading = false;
			});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		const current = detail;
		const { projectId, item } = getInput();
		const release = current?.source_release ?? item?.release ?? null;
		const key = item && release ? `${item.logical_key}:${release}` : '';

		if (sourceKey !== key) {
			sourcePath = null;
			sourceKey = key;
		}

		if (!item || !release) return;

		let cancelled = false;
		void fetchFunctionSourceLocation(projectId, item.logical_key, release).then((path) => {
			if (!cancelled) sourcePath = path;
		});

		return () => {
			cancelled = true;
		};
	});

	const metrics = $derived.by(() => {
		if (!detail) return null;
		if (!selectedExecutionId) return detail;
		if (detail.execution_type_id === selectedExecutionId) return detail;
		return scopedDetail?.execution_type_id === selectedExecutionId ? scopedDetail : null;
	});

	return {
		get detail() {
			return detail;
		},
		get loading() {
			return loading;
		},
		get errorMessage() {
			return errorMessage;
		},
		get selectedExecutionId() {
			return selectedExecutionId;
		},
		get metrics() {
			return metrics;
		},
		get scopedLoading() {
			return scopedLoading;
		},
		get scopedError() {
			return scopedError;
		},
		get sourcePath() {
			return sourcePath;
		},
		selectExecution(id: string) {
			selectedExecutionId = selectedExecutionId === id ? (getInput().executionTypeId ?? null) : id;
		},
		clearExecution() {
			selectedExecutionId = getInput().executionTypeId ?? null;
		},
		retryLoad() {
			retry += 1;
		},
		retryScoped() {
			scopedRetry += 1;
		},
	};
};
