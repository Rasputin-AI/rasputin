import {
	type CompletedInvestigationForErrorGroup,
	findCompletedInvestigationForErrorGroup,
	type ResolveInvestigationLaunchResult,
	type RouteErrorGroupInput,
	type RouteErrorGroupResult,
	resolveInvestigationLaunch,
	routeErrorGroup,
} from './lib';
import { listInvestigationsByErrorGroupId } from './lib/list-investigations-by-error-group-id';

export class Investigations {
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
