import posthog from 'posthog-js';
import { browser } from '$app/environment';
import type { UserWithOrganization } from '~core/data-types';

export const syncPostHogUser = (currentUser: UserWithOrganization | null) => {
	if (!browser || !posthog.__loaded) return;

	if (!currentUser) {
		posthog.reset();
		return;
	}

	const organization = currentUser.organization;

	posthog.identify(currentUser.id, {
		email: currentUser.email,
		name: currentUser.name,
		...(organization
			? {
					organization_id: organization.id,
					organization_name: organization.name,
					organization_slug: organization.slug,
				}
			: {}),
	});
};
