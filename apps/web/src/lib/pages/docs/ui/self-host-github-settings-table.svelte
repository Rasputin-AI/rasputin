<div class="mb-5 overflow-x-auto rounded-md border border-border-default">
	<table class="w-full min-w-136 border-collapse text-left text-sm">
		<thead class="bg-background-alternative text-foreground-light">
			<tr>
				<th class="px-4 py-3 font-medium">GitHub setting</th>
				<th class="px-4 py-3 font-medium">Value</th>
			</tr>
		</thead>
		<tbody>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Homepage URL</td>
				<td class="px-4 py-3 text-foreground-light">
					<code>https://app.example.com</code>
				</td>
			</tr>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Setup URL</td>
				<td class="px-4 py-3 text-foreground-light">
					<code>https://api.app.example.com/github/callback</code>
				</td>
			</tr>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Request user authorization during installation</td>
				<td class="px-4 py-3 text-foreground-light">Off. Leave the Callback URL blank.</td>
			</tr>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Webhook URL</td>
				<td class="px-4 py-3 text-foreground-light">
					Enable webhooks and use <code>https://api.app.example.com/github/webhook</code>.
				</td>
			</tr>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Webhook secret</td>
				<td class="px-4 py-3 text-foreground-light">
					The same value as <code>GITHUB_WEBHOOK_SECRET</code>
				</td>
			</tr>
			<tr class="border-t border-border-default">
				<td class="px-4 py-3">Repository permissions</td>
				<td class="px-4 py-3 text-foreground-light">
					<span class="font-medium text-foreground-default">Contents → Read-only</span> for source
					access
				</td>
			</tr>
		</tbody>
	</table>
</div>
