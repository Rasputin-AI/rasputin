import { findRepoScanPage } from './lib/find-repo-scan-page';
import { publishRepoScan } from './lib/publish-repo-scan';
import { saveRepoScan } from './lib/save-repo-scan';

export class RepoScans {
	static findPage = findRepoScanPage;
	static save = saveRepoScan;
	static publish = publishRepoScan;
}
