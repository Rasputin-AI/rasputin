import { publishRepoScan } from './lib/publish-repo-scan';
import { saveRepoScan } from './lib/save-repo-scan';

export class RepoScans {
	static save = saveRepoScan;
	static publish = publishRepoScan;
}
