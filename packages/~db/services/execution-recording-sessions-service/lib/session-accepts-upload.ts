import { EXECUTION_RECORDING_UPLOAD_GRACE_MS } from '~core/constants';

export const sessionAcceptsUpload = (
	session: {
		project_id: string;
		organization_id: string;
		status: string;
		expires_at: Date;
	},
	input: {
		projectId: string;
		organizationId: string;
		now: Date;
	},
) => {
	if (session.project_id !== input.projectId) return false;
	if (session.organization_id !== input.organizationId) return false;
	if (session.status === 'cancelled' || session.status === 'complete') return false;
	return session.expires_at.getTime() + EXECUTION_RECORDING_UPLOAD_GRACE_MS >= input.now.getTime();
};
