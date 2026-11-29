import { bindToolkitConnectionToProject } from './lib/bind-toolkit-connection-to-project';
import { listByProjectId } from './lib/list-by-project-id';
import { unbindToolkitConnectionFromProject } from './lib/unbind-toolkit-connection-from-project';

export class ProjectToolkitBindings {
	static listByProjectId = listByProjectId;
	static bind = bindToolkitConnectionToProject;
	static unbind = unbindToolkitConnectionFromProject;
}
