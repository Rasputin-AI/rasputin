<script lang="ts">
	import { ROUTES } from '~core/constants';
	import type { ProjectSchema } from '~db/schemas';
	import { BookSvg } from '~ui/lib/assets';
	import { Button, Input, ModalLayout } from '~ui/lib/components';

	interface Props {
		project: ProjectSchema;
		apiKey: string;
		dsn?: string;
		onClose: () => void;
	}

	let { project, apiKey, dsn }: Props = $props();
</script>

<ModalLayout>
	<div class="flex flex-col gap-4">
		<div
			class="rounded-md border border-warning-default/25 bg-warning-default/5 px-3.5 py-3 text-sm leading-body text-foreground-light"
		>
			<p>
				Copy your API key for
				<span class="font-medium text-foreground-default">{project.name}</span>
				now and store it somewhere safe. You will not be able to see it again after closing this
				dialog.
			</p>
		</div>

		<Input
			class="font-mono"
			label="Project API key"
			name="apiKey"
			value={apiKey}
			readonly
			copyable
			autocomplete="off"
		/>

		{#if dsn}
			<Input
				class="font-mono"
				label="DSN"
				name="dsn"
				value={dsn}
				readonly
				copyable
				autocomplete="off"
				hint="Use this DSN to configure the Rasputin SDK"
			/>
		{/if}

		<div
			class="text-sm leading-body text-foreground-default"
		>
			<p>Next, install Rasputin into your project</p>
			<a
				class="contents w-fit"
				href={ROUTES.web.documentation.root}
				target="_blank"
				rel="noopener noreferrer"
			>
				<Button class="mt-3" sm>
					{#snippet icon()}
						<BookSvg />
					{/snippet}
					Documentation
				</Button>
			</a>
		</div>
	</div>
</ModalLayout>
