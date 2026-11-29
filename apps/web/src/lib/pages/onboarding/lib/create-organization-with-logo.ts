import { authClient } from '$lib/shared/auth';
import { api } from '~api';
import { slugify } from '~utils/string';

type CreateOrganizationWithLogoInput = {
	userId: string;
	name: string;
	logo: File | null;
};

const maxSlugAttempts = 8;

const allocateUniqueSlug = async (name: string): Promise<string> => {
	const base = slugify(name) || 'org';

	for (let attempt = 0; attempt < maxSlugAttempts; attempt++) {
		const slug = attempt === 0 ? base : `${base}-${crypto.randomUUID().slice(0, 4)}`;
		const { data, error } = await authClient.organization.checkSlug({ slug });

		if (!error && data?.status !== false) return slug;

		const taken = error?.message === 'Organization slug already taken';
		if (error && !taken) {
			throw new Error(error.message ?? 'Failed to check organization slug.');
		}
	}

	throw new Error('Failed to create organization.');
};

export const createOrganizationWithLogo = async ({
	userId,
	name,
	logo,
}: CreateOrganizationWithLogoInput) => {
	const organizationName = name.trim();
	const slug = await allocateUniqueSlug(organizationName);

	const { data: organization, error: createError } = await authClient.organization.create({
		name: organizationName,
		slug,
		userId,
		keepCurrentActiveOrganization: false,
	});

	if (createError || !organization) {
		throw new Error(createError?.message ?? 'Failed to create organization.');
	}

	let uploadedLogo: string | null = null;
	if (logo) {
		const { data: upload, error: uploadError } = await api.organizations.logo.post({ logo });

		if (uploadError || !upload) {
			throw new Error(uploadError?.value.message ?? 'Failed to upload organization logo.');
		}

		uploadedLogo = upload.payload.logo;
	}

	return { organization, logo: uploadedLogo };
};
