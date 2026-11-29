import {
	type CompletedInvestigationForErrorGroup,
	findCompletedInvestigationForErrorGroup,
	type ResolveInvestigationLaunchResult,
	type RouteErrorGroupInput,
	type RouteErrorGroupResult,
	resolveInvestigationLaunch,
	routeErrorGroup,
} from './lib';
import { getInvestigationForUser } from './lib/get-investigation-for-user';
import { listInvestigationConversationForUser } from './lib/list-investigation-conversation-for-user';
import { listInvestigationsByErrorGroupId } from './lib/list-investigations-by-error-group-id';

export class Investigations {
	static getForUser = getInvestigationForUser;
	static listConversationForUser = listInvestigationConversationForUser;
	static async findCompletedInvestigationForErrorGroup(
		errorGroupId: string,
	): Promise<CompletedInvestigationForErrorGroup | null> {
		return findCompletedInvestigationForErrorGroup(errorGroupId);
	}

	static listByErrorGroupId = listInvestigationsByErrorGroupId;

	static async routeErrorGroup(input: RouteErrorGroupInput): Promise<RouteErrorGroupResult> {
		return routeErrorGroup(input);
	}

	static async resolveLaunch(errorGroupId: string): Promise<ResolveInvestigationLaunchResult> {
		return resolveInvestigationLaunch(errorGroupId);
	}
}
