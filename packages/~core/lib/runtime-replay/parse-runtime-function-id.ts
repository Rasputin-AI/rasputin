type ParsedRuntimeFunctionId = {
	path: string | null;
	name: string;
	line: number | null;
	column: number | null;
};

export const parseRuntimeFunctionId = (functionId: string): ParsedRuntimeFunctionId => {
	const located = /^(.+):([^:@]+)@(\d+):(\d+)$/.exec(functionId);
	if (located?.[1] && located[2] && located[3] && located[4]) {
		return {
			path: located[1],
			name: located[2],
			line: Number(located[3]),
			column: Number(located[4]),
		};
	}

	const named = /^(.+):([^:@]+)$/.exec(functionId);
	if (named?.[1] && named[2]) {
		return {
			path: named[1],
			name: named[2],
			line: null,
			column: null,
		};
	}

	return {
		path: null,
		name: functionId,
		line: null,
		column: null,
	};
};
