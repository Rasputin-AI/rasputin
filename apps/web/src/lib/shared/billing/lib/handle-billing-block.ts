import { goto } from '$app/navigation';
import { type BillingBlockCode, ROUTES } from '~core/constants';
import { toasts } from '~ui/lib/toasts';

export const handleBillingBlock = (input: {
	code?: BillingBlockCode;
	message?: string;
	organizationId?: string;
}) => {
	const organizationId = input.organizationId;
	toasts.error(input.message ?? 'Something went wrong.', {
		duration: 6,
		pauseOnHover: true,
		action:
			input.code === 'insufficient_usage' && organizationId
				? {
						label: 'View billing',
						onClick: () => {
							void goto(ROUTES.web.dashboard.orgUsage(organizationId));
						},
					}
				: undefined,
	});
};
