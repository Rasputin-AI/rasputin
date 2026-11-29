import { insertOrganizationBillingRows } from './lib/insert-organization-billing-rows';
import { isOrganizationMember } from './lib/is-organization-member';
import { listOrganizationsForUser } from './lib/list-organizations-for-user';
import { persistLastActiveOrganizationId } from './lib/persist-last-active-organization-id';
import { resolveActiveOrganizationId } from './lib/resolve-active-organization-id';

export class Organizations {
	static insertBillingRows = insertOrganizationBillingRows;
	static isOrganizationMember = isOrganizationMember;
	static listForUser = listOrganizationsForUser;
	static persistLastActiveOrganizationId = persistLastActiveOrganizationId;
	static resolveActiveOrganizationId = resolveActiveOrganizationId;
}
