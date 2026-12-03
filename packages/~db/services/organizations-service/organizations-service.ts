import { existsOrganizationMember } from './lib/exists-organization-member';
import { insertOrganizationBillingRows } from './lib/insert-organization-billing-rows';
import { isOrganizationMember } from './lib/is-organization-member';
import { persistLastActiveOrganizationId } from './lib/persist-last-active-organization-id';
import { resolveActiveOrganizationId } from './lib/resolve-active-organization-id';

export class Organizations {
	static existsMember = existsOrganizationMember;
	static insertBillingRows = insertOrganizationBillingRows;
	static isOrganizationMember = isOrganizationMember;
	static persistLastActiveOrganizationId = persistLastActiveOrganizationId;
	static resolveActiveOrganizationId = resolveActiveOrganizationId;
}
