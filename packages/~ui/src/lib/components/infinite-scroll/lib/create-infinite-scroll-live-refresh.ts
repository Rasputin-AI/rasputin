export function createInfiniteScrollLiveRefresh() {
	let inProgress = false;
	let pending = false;
	let baselineTracked = false;
	let baseline: unknown;

	return {
		get busy() {
			return inProgress;
		},

		adoptStamp(stamp: unknown) {
			baseline = stamp;
			baselineTracked = true;
			pending = false;
		},

		observeStamp(stamp: unknown): 'ignore' | 'refresh' {
			if (!baselineTracked) {
				baseline = stamp;
				baselineTracked = true;
				return 'ignore';
			}
			if (Object.is(stamp, baseline)) return 'ignore';
			baseline = stamp;
			if (inProgress) {
				pending = true;
				return 'ignore';
			}
			return 'refresh';
		},

		begin() {
			inProgress = true;
		},

		end(): 'ignore' | 'refresh' {
			inProgress = false;
			if (!pending) return 'ignore';
			pending = false;
			return 'refresh';
		},
	};
}
