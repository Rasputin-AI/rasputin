import type { ToolkitCapabilities } from '~core/data-types';
import { capitalize } from '~utils/string';
import { getComposioClient } from './init-composio-client';
import { resolveInvestigationToolkitSlug } from './investigation-toolkit-slugs';
import { UnknownToolkitError } from './unknown-toolkit-error';

const SKIP_TAGS = new Set(['important', 'deprecated', 'openworld', 'idempotent']);
const GROUP_BY_TAG: Record<string, string> = {
	read: 'Read',
	readonly: 'Read',
	write: 'Write',
	create: 'Write',
	update: 'Write',
	delete: 'Delete',
	destructive: 'Delete',
};
const GROUP_PRIORITY = ['Read', 'Write', 'Delete'];
const TOOL_LIMIT = 500;

type ComposioTool = {
	name: string;
	description?: string;
	tags?: string[];
	isDeprecated?: boolean;
};

type ToolGroup = {
	name: string;
	tools: { name: string; description: string }[];
};

const normalizeTag = (tag: string): string => tag.trim().toLowerCase().replace(/hint$/, '');

const groupNameFor = (tags: string[]): string => {
	const remaining = tags.map(normalizeTag).filter((tag) => tag && !SKIP_TAGS.has(tag));
	const mapped = remaining.map((tag) => GROUP_BY_TAG[tag]);
	const priority = GROUP_PRIORITY.find((name) => mapped.includes(name));
	if (priority) return priority;

	const firstUnmapped = remaining.find((tag) => !(tag in GROUP_BY_TAG));
	return firstUnmapped ? capitalize(firstUnmapped) : 'Other';
};

const groupRank = (name: string): number => {
	const priority = GROUP_PRIORITY.indexOf(name);
	if (priority >= 0) return priority;
	return name === 'Other' ? Number.POSITIVE_INFINITY : GROUP_PRIORITY.length;
};

const groupToolkitTools = (tools: ComposioTool[]): ToolkitCapabilities => {
	const groups = new Map<string, ToolGroup>();
	let total = 0;

	for (const tool of tools) {
		if (tool.isDeprecated) continue;

		const name = groupNameFor(tool.tags ?? []);
		const group = groups.get(name) ?? { name, tools: [] };
		group.tools.push({
			name: tool.name,
			description: tool.description?.trim() ?? '',
		});
		groups.set(name, group);
		total += 1;
	}

	return {
		groups: [...groups.values()].sort((left, right) => {
			const rank = groupRank(left.name) - groupRank(right.name);
			return rank !== 0 ? rank : left.name.localeCompare(right.name);
		}),
		total,
	};
};

export const listToolkitTools = async (toolkitSlug: string): Promise<ToolkitCapabilities> => {
	const slug = resolveInvestigationToolkitSlug(toolkitSlug);
	if (!slug) throw new UnknownToolkitError(toolkitSlug);

	const tools = await getComposioClient().tools.getRawComposioTools({
		toolkits: [slug],
		limit: TOOL_LIMIT,
	});

	return groupToolkitTools(tools);
};
