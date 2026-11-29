<script lang="ts">
	import {
		TERMS_OF_SERVICE_CREATED_ON,
		TERMS_OF_SERVICE_DESCRIPTION,
		TERMS_OF_SERVICE_UPDATED_ON,
		termsOfServiceSections,
		termsOfServiceToc,
	} from '../lib/terms-of-service';
	import LegalDocument from './legal-document.svelte';
	import PolicyBody from './policy-body.svelte';
</script>

<LegalDocument
	title="Terms of service"
	description={TERMS_OF_SERVICE_DESCRIPTION}
	createdOn={TERMS_OF_SERVICE_CREATED_ON}
	updatedOn={TERMS_OF_SERVICE_UPDATED_ON}
	toc={termsOfServiceToc}
	copyPage
>
	<PolicyBody sections={termsOfServiceSections} />
</LegalDocument>
