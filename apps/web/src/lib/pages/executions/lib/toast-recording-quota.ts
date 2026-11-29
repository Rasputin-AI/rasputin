import { goto } from '$app/navigation';
import { ROUTES } from '~core/constants';
import { toasts } from '~ui/lib/toasts';

export const toastRecordingQuotaExhausted = (organizationId?: string) => {
	toasts.error('Recording quota for this period has been reached.', {
		pauseOnHover: true,
		position: 'top-right',
		action: organizationId
			? {
					label: 'View billing',
					onClick: () => {
						void goto(ROUTES.web.dashboard.orgUsage(organizationId));
					},
				}
			: undefined,
	});
};
