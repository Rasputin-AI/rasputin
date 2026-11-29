<script lang="ts">
	import {
		PRIVACY_POLICY_CREATED_ON,
		PRIVACY_POLICY_DESCRIPTION,
		PRIVACY_POLICY_UPDATED_ON,
		privacyPolicySections,
		privacyPolicyToc,
	} from '../lib/privacy-policy';
	import LegalDocument from './legal-document.svelte';
	import PolicyBody from './policy-body.svelte';
</script>

<LegalDocument
	title="Privacy policy"
	description={PRIVACY_POLICY_DESCRIPTION}
	createdOn={PRIVACY_POLICY_CREATED_ON}
	updatedOn={PRIVACY_POLICY_UPDATED_ON}
	toc={privacyPolicyToc}
	copyPage
>
	<PolicyBody sections={privacyPolicySections} />
</LegalDocument>
