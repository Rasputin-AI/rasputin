<script lang="ts">
	import type { ProjectDsnSummary } from '~core/data-types';
	import { Button, Radio, Textarea } from '~ui/lib/components';
	import { toasts } from '~ui/lib/toasts';
	import { updateProjectSettings } from '../lib';
	import { ProjectDsnsView } from '.';

	interface Props {
		projectId: string;
		allowedOrigins: string[];
		dsns: ProjectDsnSummary[];
		onOriginsUpdated: (origins: string[]) => void;
		onDsnsChanged: () => void;
	}

	let { projectId, allowedOrigins, dsns, onOriginsUpdated, onDsnsChanged }: Props = $props();

	let override = $state<{ mode: string; text: string } | null>(null);
	let saving = $state<boolean>(false);
	let error = $state<string | null>(null);

	const savedMode = $derived(allowedOrigins.length > 0 ? 'custom' : 'any');
	const savedText = $derived(allowedOrigins.join('\n'));
	const originMode = $derived(override?.mode ?? savedMode);
	const originText = $derived(override?.text ?? savedText);
	const isDirty = $derived(originMode !== savedMode || originText !== savedText);
	const originsPlaceholder = 'https://app.example.com\nhttps://staging.example.com';

	const saveOrigins = async () => {
		error = null;
		saving = true;
		try {
			const nextOrigins =
				originMode === 'any'
					? []
					: originText
							.split('\n')
							.map((line) => line.trim())
							.filter(Boolean);
			const result = await updateProjectSettings({ projectId, allowedOrigins: nextOrigins });
			if (!result.success || !result.settings) {
				error = result.errorMessage ?? 'Failed to save allowed origins';
				return;
			}
			override = null;
			onOriginsUpdated(result.settings.allowed_origins);
			toasts.success('Allowed origins saved');
		} finally {
			saving = false;
		}
	};
</script>

<section class="flex flex-col gap-4">
	<div>
		<h2 class="text-lg font-medium text-foreground-default">Ingestion</h2>
		<p class="mt-1 text-sm text-foreground-light">
			Used by your applications to send errors to Rasputin.
		</p>
	</div>

	<ProjectDsnsView {projectId} {dsns} onChanged={onDsnsChanged} />

	<div class="flex flex-col gap-3 pt-2">
		<div>
			<h3 class="text-sm font-medium text-foreground-default">Allowed origins</h3>
			<p class="mt-1 text-sm text-foreground-light">
				Optional CORS allowlist for ingest requests that use a project DSN.
			</p>
		</div>

		<div class="flex flex-col gap-2">
			<Radio
				name="origin-mode"
				group={originMode}
				value="any"
				label="Any origin"
				onchange={() => {
					override = { mode: 'any', text: originText };
				}}
			/>
			<Radio
				name="origin-mode"
				group={originMode}
				value="custom"
				label="Custom origins"
				onchange={() => {
					override = { mode: 'custom', text: originText };
				}}
			/>
		</div>

		{#if originMode === 'custom'}
			<Textarea
				label="Allowed origins"
				name="allowed-origins"
				placeholder={originsPlaceholder}
				value={originText}
				rows={4}
				oninput={(event: Event) => {
					const target = event.currentTarget;
					if (!(target instanceof HTMLTextAreaElement)) return;
					override = { mode: 'custom', text: target.value };
				}}
			/>
		{/if}

		{#if error}
			<p class="text-sm text-error">{error}</p>
		{/if}

		<div>
			<Button sm onclick={saveOrigins} disabled={!isDirty || saving} loading={saving}>
				Save origins
			</Button>
		</div>
	</div>
</section>
