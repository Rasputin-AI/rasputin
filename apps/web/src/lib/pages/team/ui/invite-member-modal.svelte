<script lang="ts">
	import type { InvitationSchema } from '~db/schemas';
	import { ModalFooterActions, ModalLayout, Textarea } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { inviteTeamMember } from '../lib';
	import { inviteEmailsError, parseInviteEmails } from '../lib/parse-invite-emails';

	interface Props {
		organizationId: string;
		organizationName: string;
		onClose: () => void;
		onInvited: (invitations: InvitationSchema[]) => void;
	}

	let { organizationId, organizationName, onClose, onInvited }: Props = $props();

	const formId = 'invite-member-form';

	let emailsValue = $state('');
	let emailsError = $state<string | undefined>(undefined);
	let submitting = $state(false);

	const handleSubmit = async (event: SubmitEvent) => {
		event.preventDefault();
		emailsError = undefined;

		const emails = parseInviteEmails(emailsValue);
		const error = inviteEmailsError(emails);
		if (error) {
			emailsError = error;
			return;
		}

		submitting = true;
		try {
			const sent: InvitationSchema[] = [];
			const failed: string[] = [];

			for (const email of emails) {
				try {
					sent.push(await inviteTeamMember(organizationId, email));
				} catch {
					failed.push(email);
				}
			}

			if (sent.length > 0) onInvited(sent);

			if (failed.length === 0) {
				onClose();
				toasts.success(sent.length === 1 ? 'Invitation sent' : 'Invitations sent');
				return;
			}

			emailsValue = failed.join(', ');
			toasts.error(
				failed.length === 1
					? `Failed to invite ${failed[0]}`
					: `Failed to invite ${failed.length} people`,
			);
		} finally {
			submitting = false;
		}
	};
</script>

<form id={formId} class="contents" onsubmit={handleSubmit} novalidate>
	<ModalLayout>
		<p class="text-sm leading-body text-foreground-light">
			Invite people to join
			<span class="font-medium text-foreground-default">{organizationName}</span>
			as members. Separate emails with a comma.
		</p>

		<div class="flex w-full flex-col gap-1.5">
			<Textarea
				label="Emails"
				name="emails"
				placeholder="jordan@example.com, alex@example.com"
				rows={4}
				resize={false}
				bind:value={emailsValue}
				error={emailsError}
				autocomplete="off"
				disabled={submitting}
			/>
			<p class="text-xs text-foreground-light">You can only add up to 10 users at a time.</p>
		</div>

		{#snippet footer()}
			<ModalFooterActions
				{onClose}
				submitLabel="Send invitations"
				submitForm={formId}
				submitLoading={submitting}
			/>
		{/snippet}
	</ModalLayout>
</form>
