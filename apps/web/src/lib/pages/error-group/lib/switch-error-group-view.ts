import { pushState } from '$app/navigation';
import { page } from '$app/state';

export const switchErrorGroupView = (
	event: MouseEvent & { currentTarget: HTMLAnchorElement },
	investigationId: string | null,
	active: boolean,
) => {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
	    return;
	}

	event.preventDefault();
	if (!active) {
		pushState(event.currentTarget.href, {
			...page.state,
			errorGroupInvestigation: investigationId,
		});
	}
};
