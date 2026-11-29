type ToolkitTool = {
	name: string;
	description: string;
};

type ToolkitToolGroup = {
	name: string;
	tools: ToolkitTool[];
};

export type ToolkitCapabilities = {
	groups: ToolkitToolGroup[];
	total: number;
};
