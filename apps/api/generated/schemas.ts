import { Type as t, type Static } from '@sinclair/typebox'


export type ConversationMessageSchema = Static<typeof ConversationMessageSchema>
export const ConversationMessageSchema = t.Object({
id: t.String(),
conversation_id: t.String(),
position: t.String(),
reply_to_message_id: t.Union([
t.String(),
t.Null()
]),
role: t.Union([
t.Literal("user"),
t.Literal("assistant"),
t.Literal("system")
]),
sender_type: t.Union([
t.Literal("user"),
t.Literal("system"),
t.Literal("agent")
]),
sender_user_id: t.Union([
t.String(),
t.Null()
]),
sender_agent_key: t.Union([
t.String(),
t.Null()
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("completed"),
t.Literal("failed"),
t.Literal("cancelled")
]),
content: t.Object({
version: t.Literal(1),
parts: t.Array(t.Union([
t.Object({
id: t.String(),
type: t.Literal("text"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("reasoning"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("tool"),
name: t.String(),
kind: t.Union([
t.Literal("file"),
t.Literal("search"),
t.Literal("command"),
t.Literal("patch"),
t.Literal("other")
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
title: t.String(),
path: t.Union([
t.String(),
t.Null()
]),
command: t.Union([
t.String(),
t.Null()
]),
pattern: t.Union([
t.String(),
t.Null()
]),
exit_code: t.Union([
t.Number(),
t.Null()
]),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("todos"),
name: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
items: t.Array(t.Object({
content: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("completed"),
t.Literal("cancelled"),
t.Literal("in_progress")
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("diff"),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("report"),
revision_id: t.String(),
fix_revision_id: t.Union([
t.String(),
t.Null()
]),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("fix"),
revision_id: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("unknown"),
kind: t.String(),
payload: t.Record(t.String(), t.Unknown()),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
})
]))
}),
source_message_ids: t.Array(t.String()),
model_id: t.Union([
t.String(),
t.Null()
]),
error: t.Union([
t.Object({
name: t.String(),
message: t.Union([
t.String(),
t.Null()
])
}),
t.Null()
]),
created_at: t.Date(),
updated_at: t.Date(),
started_at: t.Union([
t.Date(),
t.Null()
]),
completed_at: t.Union([
t.Date(),
t.Null()
])
})

export type ActiveConversationTurn = Static<typeof ActiveConversationTurn>
export const ActiveConversationTurn = t.Object({
reply: ConversationMessageSchema,
prompt: ConversationMessageSchema,
previousPromptId: t.Union([
t.String(),
t.Null()
])
})

export type UserSchema = Static<typeof UserSchema>
export const UserSchema = t.Object({
id: t.String(),
email: t.String(),
emailVerified: t.Boolean(),
image: t.Union([
t.String(),
t.Null()
]),
name: t.String(),
createdAt: t.Date(),
updatedAt: t.Date(),
lastActiveOrganizationId: t.Union([
t.String(),
t.Null()
]),
stripeCustomerId: t.Union([
t.String(),
t.Null()
])
})

export type AuthUser = Static<typeof AuthUser>
export const AuthUser = UserSchema

export type AuthSession = Static<typeof AuthSession>
export const AuthSession = t.Object({
id: t.String(),
expiresAt: t.Date(),
token: t.String(),
createdAt: t.Date(),
updatedAt: t.Date(),
userId: t.String(),
ipAddress: t.Union([
t.String(),
t.Null()
]),
userAgent: t.Union([
t.String(),
t.Null()
]),
activeOrganizationId: t.Union([
t.String(),
t.Null()
])
})

export type CodeSnippet = Static<typeof CodeSnippet>
export const CodeSnippet = t.Object({
path: t.String(),
release: t.String(),
target_line: t.Number(),
start_line: t.Number(),
end_line: t.Number(),
lines: t.Array(t.String())
})

export type CodeSnippetResult = Static<typeof CodeSnippetResult>
export const CodeSnippetResult = t.Object({
snippet: t.Union([
CodeSnippet,
t.Null()
]),
reason: t.Union([
t.String(),
t.Null()
])
})

export type ConversationSender = Static<typeof ConversationSender>
export const ConversationSender = t.Union([
t.Object({
type: t.Literal('user'),
user_id: t.String()
}),
t.Object({
type: t.Literal('agent'),
agent_key: t.String()
}),
t.Object({
type: t.Literal('system')
})
])

export type ConversationUsage = Static<typeof ConversationUsage>
export const ConversationUsage = t.Object({
inputTokens: t.Number(),
outputTokens: t.Number(),
cacheReadTokens: t.Number(),
cacheWriteTokens: t.Number(),
requestCount: t.Number()
})

export type DiscordGuildConnectionSummary = Static<typeof DiscordGuildConnectionSummary>
export const DiscordGuildConnectionSummary = t.Object({
id: t.String(),
guild_id: t.String(),
guild_name: t.String(),
icon_url: t.Union([
t.String(),
t.Null()
])
})

export type InvestigationTrigger = Static<typeof InvestigationTrigger>
export const InvestigationTrigger = t.Union([
t.Literal("regression"),
t.Literal("new_fingerprint")
])

export type InvestigationStatus = Static<typeof InvestigationStatus>
export const InvestigationStatus = t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("completed"),
t.Literal("failed")
])

export type InvestigationConfidence = Static<typeof InvestigationConfidence>
export const InvestigationConfidence = t.Union([
t.Literal("low"),
t.Literal("high"),
t.Literal("medium")
])

export type RemediationType = Static<typeof RemediationType>
export const RemediationType = t.Union([
t.Literal("code_fix"),
t.Literal("operational"),
t.Literal("external"),
t.Literal("transient")
])

export type ResolvedVia = Static<typeof ResolvedVia>
export const ResolvedVia = t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence"),
t.Literal("stale"),
t.Literal("manual")
])

type ErrorGroupHistoryEpisode = Static<typeof ErrorGroupHistoryEpisode>
const ErrorGroupHistoryEpisode = t.Object({
kind: t.Literal('episode'),
created_at: t.Date(),
started_at: t.Union([
t.Date(),
t.Null()
]),
completed_at: t.Union([
t.Date(),
t.Null()
]),
investigation_id: t.String(),
trigger_reason: InvestigationTrigger,
status: InvestigationStatus,
confidence: t.Union([
InvestigationConfidence,
t.Null()
]),
summary: t.Union([
t.String(),
t.Null()
]),
remediation_type: t.Union([
RemediationType,
t.Null()
]),
fix_pr_number: t.Union([
t.Number(),
t.Null()
]),
fix_pr_url: t.Union([
t.String(),
t.Null()
]),
closed_via: t.Union([
ResolvedVia,
t.Null()
])
})

type ErrorGroupHistoryReopened = Static<typeof ErrorGroupHistoryReopened>
const ErrorGroupHistoryReopened = t.Object({
kind: t.Literal('reopened'),
created_at: t.Date()
})

type ErrorGroupHistoryFixDeployed = Static<typeof ErrorGroupHistoryFixDeployed>
const ErrorGroupHistoryFixDeployed = t.Object({
kind: t.Literal('fix_deployed'),
created_at: t.Date(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
deploy_id: t.String(),
via: t.Union([
ResolvedVia,
t.Null()
]),
still_occurring: t.Union([
t.Boolean(),
t.Null()
])
})

type ErrorGroupHistoryResolved = Static<typeof ErrorGroupHistoryResolved>
const ErrorGroupHistoryResolved = t.Object({
kind: t.Literal('resolved'),
created_at: t.Date(),
via: ResolvedVia
})

export type StackFrame = Static<typeof StackFrame>
export const StackFrame = t.Object({
filename: t.String(),
in_app: t.Boolean(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
function: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
lineno: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
colno: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})

export type Environment = Static<typeof Environment>
export const Environment = t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
])

export type FrameResolution = Static<typeof FrameResolution>
export const FrameResolution = t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("exact")
])

type ErrorGroupDetailStack = Static<typeof ErrorGroupDetailStack>
const ErrorGroupDetailStack = t.Object({
occurrence_id: t.String(),
throw_frame_index: t.Number(),
release: t.String(),
frames: t.Array(StackFrame),
environment: Environment,
resolution: t.Union([
FrameResolution,
t.Null()
]),
occurred_at: t.Date(),
is_latest: t.Boolean(),
is_cycle_scoped: t.Boolean(),
used_fallback: t.Boolean()
})

export type ErrorGroupHistoryItem = Static<typeof ErrorGroupHistoryItem>
export const ErrorGroupHistoryItem = t.Union([
ErrorGroupHistoryFixDeployed,
ErrorGroupHistoryEpisode,
ErrorGroupHistoryReopened,
ErrorGroupHistoryResolved
])

export type ErrorGroupClassification = Static<typeof ErrorGroupClassification>
export const ErrorGroupClassification = t.Union([
t.Literal("valid"),
t.Literal("noise")
])

export type ResolutionState = Static<typeof ResolutionState>
export const ResolutionState = t.Union([
t.Literal("resolved"),
t.Literal("open"),
t.Literal("ignored")
])

export type PendingResolutionType = Static<typeof PendingResolutionType>
export const PendingResolutionType = t.Union([
t.Literal("commit"),
t.Literal("next_deploy")
])

export type ErrorGroupDetailSchema = Static<typeof ErrorGroupDetailSchema>
export const ErrorGroupDetailSchema = t.Object({
id: t.String(),
project_id: t.String(),
project_name: t.String(),
headline: t.Union([
t.String(),
t.Null()
]),
message: t.String(),
error_type: t.String(),
culprit: t.Union([
t.String(),
t.Null()
]),
classification: t.Union([
ErrorGroupClassification,
t.Null()
]),
resolution_state: ResolutionState,
resolved_via: t.Union([
ResolvedVia,
t.Null()
]),
pending_resolution_type: t.Union([
PendingResolutionType,
t.Null()
]),
pending_resolution_commit_sha: t.Union([
t.String(),
t.Null()
]),
pending_resolution_requested_at: t.Union([
t.Date(),
t.Null()
]),
occurrence_count: t.Number(),
first_seen_at: t.Date(),
last_seen_at: t.Date(),
daily_counts: t.Record(t.String(), t.Number()),
stack: t.Union([
ErrorGroupDetailStack,
t.Null()
]),
history: t.Array(ErrorGroupHistoryItem)
})

export type ErrorGroupHistoryEpisodeInput = Static<typeof ErrorGroupHistoryEpisodeInput>
export const ErrorGroupHistoryEpisodeInput = t.Object({
id: t.String(),
previous_investigation_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
started_at: t.Union([
t.Date(),
t.Null()
]),
completed_at: t.Union([
t.Date(),
t.Null()
]),
trigger_reason: InvestigationTrigger,
status: InvestigationStatus,
confidence: t.Union([
InvestigationConfidence,
t.Null()
]),
summary: t.Union([
t.String(),
t.Null()
]),
remediation_type: t.Union([
RemediationType,
t.Null()
]),
fix_pr_number: t.Union([
t.Number(),
t.Null()
])
})

export type ErrorGroupHistoryEventInput = Static<typeof ErrorGroupHistoryEventInput>
export const ErrorGroupHistoryEventInput = t.Union([
t.Object({
type: t.Literal('fix_deployed'),
id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
via: t.Union([
ResolvedVia,
t.Null()
]),
deploy_id: t.String(),
still_occurring: t.Union([
t.Boolean(),
t.Null()
])
}),
t.Object({
type: t.Literal('reopened'),
id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date()
}),
t.Object({
type: t.Literal('resolved'),
id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
via: ResolvedVia
}),
t.Object({
type: t.Literal('triaged'),
id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date()
})
])

export type InstrumentationParamBinding = Static<typeof InstrumentationParamBinding>
const InstrumentationParamBindingRecursive = t.Recursive(This => t.Union([
t.Object({
kind: t.Literal('identifier'),
name: t.String()
}),
t.Object({
kind: t.Literal('object'),
properties: t.Array(t.Object({
key: t.String(),
binding: This
}))
}),
t.Object({
kind: t.Literal('array'),
elements: t.Array(t.Union([
This,
t.Object({
kind: t.Literal('omitted')
})
]))
}),
t.Object({
kind: t.Literal('rest'),
binding: This
}),
t.Object({
kind: t.Literal('omitted')
})
]));
export const InstrumentationParamBinding = t.Unsafe<Static<typeof InstrumentationParamBindingRecursive>>(InstrumentationParamBindingRecursive);

export type InstrumentationManifestSourceFile = Static<typeof InstrumentationManifestSourceFile>
export const InstrumentationManifestSourceFile = t.Object({
packageName: t.Optional(t.String()),
packageRelativePath: t.String(),
repositoryPath: t.Optional(t.String())
})

export type SourceVerification = Static<typeof SourceVerification>
export const SourceVerification = t.Object({
status: t.Union([
t.Literal('verified'),
t.Literal('partial'),
t.Literal('ambiguous'),
t.Literal('unavailable'),
t.Literal('commit_not_found')
]),
verified: t.Number(),
unresolved: t.Array(t.Object({
packageName: t.Optional(t.String()),
packageRelativePath: t.String(),
reason: t.Union([
t.Literal('not_found'),
t.Literal('ambiguous'),
t.Literal('invalid_mapping'),
t.Literal('github_unavailable'),
t.Literal('commit_not_found')
]),
candidates: t.Optional(t.Array(t.String()))
})),
packages: t.Optional(t.Array(t.Object({
packageName: t.Optional(t.String()),
repositoryRoot: t.String()
})))
})

export type InstrumentationManifestContent = Static<typeof InstrumentationManifestContent>
export const InstrumentationManifestContent = t.Object({
schema_version: t.Literal(4),
sourceRoots: t.Optional(t.Object({
default: t.Optional(t.String()),
packages: t.Record(t.String(), t.String())
})),
verification: t.Optional(SourceVerification),
sources: t.Array(InstrumentationManifestSourceFile)
})

export type ErrorGroupListItemSchema = Static<typeof ErrorGroupListItemSchema>
export const ErrorGroupListItemSchema = t.Object({
id: t.String(),
project_id: t.String(),
project_name: t.String(),
headline: t.Union([
t.String(),
t.Null()
]),
message: t.String(),
classification: t.Union([
ErrorGroupClassification,
t.Null()
]),
resolution_state: ResolutionState,
resolved_via: t.Union([
ResolvedVia,
t.Null()
]),
pending_resolution_type: t.Union([
PendingResolutionType,
t.Null()
]),
occurrence_count: t.Union([
t.Number(),
t.Null()
]),
last_seen_at: t.Union([
t.Date(),
t.Null()
]),
created_at: t.Date()
})

export type SetErrorGroupPendingResolutionBodySchema = Static<typeof SetErrorGroupPendingResolutionBodySchema>
export const SetErrorGroupPendingResolutionBodySchema = t.Object({
type: PendingResolutionType,
commitSha: t.Optional(t.String())
})

export type ErrorGroupPendingResolutionSchema = Static<typeof ErrorGroupPendingResolutionSchema>
export const ErrorGroupPendingResolutionSchema = t.Object({
pending_resolution_type: PendingResolutionType,
pending_resolution_commit_sha: t.Union([
t.String(),
t.Null()
]),
pending_resolution_requested_at: t.Date()
})

export type RuntimeExecutionState = Static<typeof RuntimeExecutionState>
export const RuntimeExecutionState = t.Object({
version: t.Literal(4),
captureProfile: t.Object({
source: t.Union([
t.Literal("manual"),
t.Literal("automatic"),
t.Literal("scope-only")
]),
functionBoundaries: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
]),
functionValues: t.Union([
t.Literal("none"),
t.Literal("full"),
t.Literal("selective")
]),
timings: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
])
}),
executionId: t.String(),
execution: t.Object({
kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
name: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
eventType: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
request: t.Optional(t.Union([
t.Object({
method: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
route: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
status: t.Optional(t.Union([
t.Number(),
t.Null(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
functions: t.Array(t.Object({
functionId: t.String(),
name: t.String(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
params: t.Optional(t.Union([
t.Array(InstrumentationParamBinding),
t.Undefined()
])),
parentAttribution: t.Optional(t.Union([
t.Literal("pre_body_parameter_evaluation"),
t.Undefined()
])),
moduleIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
planIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})),
events: t.Array(t.Union([
t.Object({
type: t.Literal("function_enter"),
callId: t.Number(),
functionId: t.String(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
args: t.Optional(t.Union([
t.Array(t.Unknown()),
t.Undefined()
])),
argsOmitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
])),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
capturedAt: t.Optional(t.Union([
t.Literal("enter"),
t.Literal("throw"),
t.Undefined()
])),
provenance: t.Optional(t.Union([
t.Literal("observed"),
t.Literal("inferred"),
t.Literal("inferred-ambiguous"),
t.Literal("unlinked"),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_exit"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
returnValue: t.Optional(t.Unknown())
}),
t.Object({
type: t.Literal("function_throw"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
error: t.Optional(t.Unknown()),
throwLocation: t.Optional(t.Union([
t.Object({
file: t.String(),
inApp: t.Boolean(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
function: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_calls_suppressed"),
functionId: t.String(),
suppressedCallCount: t.Number(),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
lastTimestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationCount: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
totalDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("awaited"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
value: t.Optional(t.Unknown()),
omitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("expression_observed"),
siteId: t.Union([
t.String(),
t.Number()
]),
value: t.Unknown(),
callId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})
])),
startedAt: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
recorder: t.Optional(t.Union([
t.Object({
inlineWallTimeMs: t.Number()
}),
t.Undefined()
])),
input: t.Optional(t.Unknown()),
durationSampling: t.Optional(t.Union([
t.Object({
policy: t.Literal("progressive")
}),
t.Undefined()
])),
truncated: t.Optional(t.Union([
t.Object({
eventsDropped: t.Number()
}),
t.Undefined()
])),
capture: t.Optional(t.Union([
t.Object({
completeness: t.Union([
t.Literal("partial"),
t.Literal("unavailable")
]),
reason: t.Union([
t.Literal("process_memory_budget"),
t.Literal("long_lived_execution_budget"),
t.Literal("retained_state_evicted"),
t.Literal("attribution_invariant"),
t.Literal("plan_disabled_after_attribution_invariant"),
t.Literal("values_off"),
t.Literal("helpers_sparse"),
t.Literal("value_observations_omitted"),
t.Literal("open_execution_budget"),
t.Literal("structural_events_truncated")
]),
valuesDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
eventsDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
buildId: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
historyLinks: t.Optional(t.Union([
t.Array(t.Object({
executionId: t.String(),
relationship: t.Union([
t.Literal("inferred"),
t.Literal("observed-write"),
t.Literal("last-observed-write")
]),
key: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
t.Undefined()
])),
notes: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
})

export type ErrorGroupRuntimeReplaySchema = Static<typeof ErrorGroupRuntimeReplaySchema>
export const ErrorGroupRuntimeReplaySchema = t.Object({
runtime_state: t.Union([
RuntimeExecutionState,
t.Null()
]),
reason: t.Union([
t.String(),
t.Null()
])
})

export type ErrorGroupSourceFile = Static<typeof ErrorGroupSourceFile>
export const ErrorGroupSourceFile = t.Object({
path: t.String(),
release: t.String(),
lines: t.Array(t.String())
})

export type ErrorGroupSourceFileSchema = Static<typeof ErrorGroupSourceFileSchema>
export const ErrorGroupSourceFileSchema = t.Object({
file: t.Union([
ErrorGroupSourceFile,
t.Null()
]),
reason: t.Union([
t.String(),
t.Null()
]),
release: t.Union([
t.String(),
t.Null()
]),
candidates: t.Array(t.String())
})

export type ErrorGroupStackSnippet = Static<typeof ErrorGroupStackSnippet>
export const ErrorGroupStackSnippet = CodeSnippet

export type ErrorGroupStackSnippetSchema = Static<typeof ErrorGroupStackSnippetSchema>
export const ErrorGroupStackSnippetSchema = CodeSnippetResult

export type ExecutionMetricSummary = Static<typeof ExecutionMetricSummary>
export const ExecutionMetricSummary = t.Object({
started_executions: t.Union([
t.String(),
t.Null()
]),
completed_executions: t.Union([
t.String(),
t.Null()
]),
failed_executions: t.Union([
t.String(),
t.Null()
]),
failure_rate: t.Union([
t.Number(),
t.Null()
]),
duration_sample_count: t.Union([
t.String(),
t.Null()
]),
average_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p50_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p95_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p99_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p50_overflow: t.Boolean(),
p95_overflow: t.Boolean(),
p99_overflow: t.Boolean()
})

export type ExecutionMetricHistoryBucket = Static<typeof ExecutionMetricHistoryBucket>
export const ExecutionMetricHistoryBucket = t.Intersect([
ExecutionMetricSummary,
t.Object({
from: t.Date(),
to: t.Date()
})
])

export type ExecutionFunctionCallsPerExecution = Static<typeof ExecutionFunctionCallsPerExecution>
export const ExecutionFunctionCallsPerExecution = t.Object({
logical_key: t.String(),
started_calls: t.String(),
started_executions: t.String(),
average_calls_per_execution: t.Union([
t.Number(),
t.Null()
])
})

export type ExecutionTypeMetrics = Static<typeof ExecutionTypeMetrics>
export const ExecutionTypeMetrics = t.Object({
summary: ExecutionMetricSummary,
history: t.Array(ExecutionMetricHistoryBucket),
deployments: t.Array(t.Object({
id: t.String(),
release: t.String(),
first_seen_at: t.Date()
})),
from: t.Date(),
to: t.Date(),
bucket_minutes: t.Number()
})

export type ExecutionRecorderSessionOverrides = Static<typeof ExecutionRecorderSessionOverrides>
export const ExecutionRecorderSessionOverrides = t.Object({
maxCapturedCallsPerFunction: t.Optional(t.Number()),
maxExecutionHoldMs: t.Optional(t.Number()),
maxDepth: t.Optional(t.Number()),
maxObjectKeys: t.Optional(t.Number()),
maxArrayElements: t.Optional(t.Number()),
maxStringLength: t.Optional(t.Number()),
maxSerializedValueBytes: t.Optional(t.Number()),
excludeSources: t.Optional(t.Array(t.String())),
redactKeys: t.Optional(t.Array(t.String()))
})

export type ExecutionRecorderSettings = Static<typeof ExecutionRecorderSettings>
export const ExecutionRecorderSettings = t.Intersect([
ExecutionRecorderSessionOverrides,
t.Object({
recorder_enabled: t.Optional(t.Boolean()),
fullCaptureDurationMs: t.Optional(t.Number()),
maxEventsPerExecution: t.Optional(t.Number()),
maxActiveMemoryBytes: t.Optional(t.Number()),
maxRetainedErrorRecordings: t.Optional(t.Number())
})
])

export type ExecutionRecordingSessionStatus = Static<typeof ExecutionRecordingSessionStatus>
export const ExecutionRecordingSessionStatus = t.Union([
t.Literal('active'),
t.Literal('cancelled'),
t.Literal('expired'),
t.Literal('complete')
])

export type RuntimeExecutionKind = Static<typeof RuntimeExecutionKind>
export const RuntimeExecutionKind = t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
])

export type ExecutionTypeListItem = Static<typeof ExecutionTypeListItem>
export const ExecutionTypeListItem = t.Object({
id: t.String(),
execution_key: t.String(),
environment: Environment,
kind: RuntimeExecutionKind,
http_method: t.Union([
t.String(),
t.Null()
]),
route: t.Union([
t.String(),
t.Null()
]),
name: t.Union([
t.String(),
t.Null()
]),
last_seen_at: t.Union([
t.Date(),
t.Null()
]),
started_executions: t.Union([
t.String(),
t.Null()
]),
average_duration_ms: t.Union([
t.Number(),
t.Null()
]),
failure_rate: t.Union([
t.Number(),
t.Null()
]),
duration_sample_count: t.Union([
t.String(),
t.Null()
]),
session: t.Union([
t.Object({
id: t.String(),
status: ExecutionRecordingSessionStatus,
requested_count: t.Number(),
received_count: t.Number(),
expires_at: t.Date()
}),
t.Null()
])
})

export type ExecutionTypeListPayload = Static<typeof ExecutionTypeListPayload>
export const ExecutionTypeListPayload = t.Object({
items: t.Array(ExecutionTypeListItem),
next_cursor: t.Union([
t.String(),
t.Null()
])
})

export type ExecutionRecordingListItem = Static<typeof ExecutionRecordingListItem>
export const ExecutionRecordingListItem = t.Object({
id: t.String(),
outcome: t.Union([
t.Literal('success'),
t.Literal('error')
]),
kind: RuntimeExecutionKind,
request_method: t.Union([
t.String(),
t.Null()
]),
request_status: t.Union([
t.Number(),
t.Null()
]),
duration_ms: t.Union([
t.Number(),
t.Null()
]),
release: t.String(),
created_at: t.Date()
})

export type ExecutionRecordingListPayload = Static<typeof ExecutionRecordingListPayload>
export const ExecutionRecordingListPayload = t.Object({
items: t.Array(ExecutionRecordingListItem),
next_cursor: t.Union([
t.String(),
t.Null()
])
})

export type ExecutionTypeDetail = Static<typeof ExecutionTypeDetail>
export const ExecutionTypeDetail = t.Object({
id: t.String(),
execution_key: t.String(),
environment: Environment,
kind: RuntimeExecutionKind,
http_method: t.Union([
t.String(),
t.Null()
]),
route: t.Union([
t.String(),
t.Null()
]),
name: t.Union([
t.String(),
t.Null()
]),
first_seen_at: t.Union([
t.Date(),
t.Null()
]),
last_seen_at: t.Union([
t.Date(),
t.Null()
]),
session: t.Union([
t.Object({
id: t.String(),
status: ExecutionRecordingSessionStatus,
requested_count: t.Number(),
received_count: t.Number(),
expires_at: t.Date(),
created_at: t.Date(),
seen_by_sdk: t.Boolean()
}),
t.Null()
])
})

export type ExecutionRecordingReplay = Static<typeof ExecutionRecordingReplay>
export const ExecutionRecordingReplay = t.Object({
runtime_state: t.Union([
RuntimeExecutionState,
t.Null()
]),
reason: t.Union([
t.String(),
t.Null()
])
})

export type ExecutionRecordingSessionPayload = Static<typeof ExecutionRecordingSessionPayload>
export const ExecutionRecordingSessionPayload = t.Object({
id: t.String(),
status: ExecutionRecordingSessionStatus,
requested_count: t.Number(),
expires_at: t.Date()
})

export type CreateExecutionRecordingSessionPayload = Static<typeof CreateExecutionRecordingSessionPayload>
export const CreateExecutionRecordingSessionPayload = t.Intersect([
ExecutionRecordingSessionPayload,
t.Object({
execution_type_id: t.String()
})
])

export type ExecutionRecordingLiveEvent = Static<typeof ExecutionRecordingLiveEvent>
export const ExecutionRecordingLiveEvent = t.Object({
execution_key: t.String(),
environment: Environment,
kind: t.Union([
t.Literal('session_seen'),
t.Literal('recording_captured')
])
})

export type FingerprintTier = Static<typeof FingerprintTier>
export const FingerprintTier = t.Union([
t.Literal('in_app'),
t.Literal('vendor'),
t.Literal('message')
])

export type ErrorOrigin = Static<typeof ErrorOrigin>
export const ErrorOrigin = t.Union([
t.Literal("server"),
t.Literal("client")
])

export type FingerprintIdentity = Static<typeof FingerprintIdentity>
export const FingerprintIdentity = t.Object({
version: t.Number(),
tier: FingerprintTier,
origin: ErrorOrigin,
type: t.String(),
code: t.Union([
t.String(),
t.Null()
]),
frames: t.Array(t.String()),
message: t.Union([
t.String(),
t.Null()
])
})

export type FunctionMetricSummary = Static<typeof FunctionMetricSummary>
export const FunctionMetricSummary = t.Object({
started_calls: t.Union([
t.String(),
t.Null()
]),
completed_calls: t.Union([
t.String(),
t.Null()
]),
failed_calls: t.Union([
t.String(),
t.Null()
]),
failure_rate: t.Union([
t.Number(),
t.Null()
]),
duration_sample_count: t.Union([
t.String(),
t.Null()
]),
average_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p50_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p95_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p50_overflow: t.Boolean(),
p95_overflow: t.Boolean()
})

export type FunctionHistoryBucket = Static<typeof FunctionHistoryBucket>
export const FunctionHistoryBucket = t.Intersect([
FunctionMetricSummary,
t.Object({
from: t.Date(),
to: t.Date()
})
])

export type FunctionExecution = Static<typeof FunctionExecution>
export const FunctionExecution = t.Intersect([
t.Pick(ExecutionTypeListItem, t.Union([
t.Literal('id'),
t.Literal('execution_key'),
t.Literal('environment'),
t.Literal('kind'),
t.Literal('http_method'),
t.Literal('route'),
t.Literal('name')
])),
t.Object({
started_calls: t.String(),
failed_calls: t.String(),
p95_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p95_overflow: t.Boolean(),
average_calls_per_execution: t.Union([
t.Number(),
t.Null()
])
})
])

export type FunctionMetricsSourceRange = Static<typeof FunctionMetricsSourceRange>
export const FunctionMetricsSourceRange = t.Object({
start_line: t.Number(),
start_column: t.Number(),
end_line: t.Number(),
end_column: t.Number()
})

export type FunctionListItem = Static<typeof FunctionListItem>
export const FunctionListItem = t.Object({
logical_key: t.String(),
identity_kind: t.Union([
t.Literal('stable'),
t.Literal('release_scoped')
]),
release: t.Union([
t.String(),
t.Null()
]),
binding_name: t.Union([
t.String(),
t.Null()
]),
path: t.Union([
t.String(),
t.Null()
]),
source_range: t.Union([
FunctionMetricsSourceRange,
t.Null()
]),
average_duration_ms: t.Union([
t.Number(),
t.Null()
]),
p95_duration_ms: t.Union([
t.Number(),
t.Null()
]),
duration_sample_count: t.Union([
t.String(),
t.Null()
]),
p95_overflow: t.Boolean(),
started_calls: t.Union([
t.String(),
t.Null()
]),
completed_calls: t.Union([
t.String(),
t.Null()
]),
failed_calls: t.Union([
t.String(),
t.Null()
]),
failure_rate: t.Union([
t.Number(),
t.Null()
]),
average_calls_per_execution: t.Union([
t.Number(),
t.Null()
]),
last_observed_at: t.Union([
t.Date(),
t.Null()
])
})

export type FunctionDetail = Static<typeof FunctionDetail>
export const FunctionDetail = t.Object({
function: t.Pick(FunctionListItem, t.Union([
t.Literal('logical_key'),
t.Literal('identity_kind'),
t.Literal('binding_name'),
t.Literal('path'),
t.Literal('source_range')
])),
source_release: t.String(),
observed_releases: t.Array(t.String()),
deployments: t.Array(t.Object({
id: t.String(),
release: t.String(),
first_seen_at: t.Date()
})),
from: t.Date(),
to: t.Date(),
bucket_minutes: t.Number(),
executions: t.Array(FunctionExecution),
execution_type_id: t.Union([
t.String(),
t.Null()
]),
summary: FunctionMetricSummary,
average_calls_per_execution: t.Union([
t.Number(),
t.Null()
]),
history: t.Array(FunctionHistoryBucket)
})

export type FunctionListRange = Static<typeof FunctionListRange>
export const FunctionListRange = t.Union([
t.Literal("1h"),
t.Literal("24h"),
t.Literal("7d"),
t.Literal("30d"),
t.Literal("90d"),
t.Literal("custom")
])

export type FunctionListSort = Static<typeof FunctionListSort>
export const FunctionListSort = t.Union([
t.Literal("calls"),
t.Literal("average"),
t.Literal("failure")
])

export type FunctionListActivity = Static<typeof FunctionListActivity>
export const FunctionListActivity = t.Union([
t.Literal("all"),
t.Literal("observed"),
t.Literal("unobserved")
])

export type FunctionListPayload = Static<typeof FunctionListPayload>
export const FunctionListPayload = t.Object({
items: t.Array(FunctionListItem),
next_cursor: t.Union([
t.String(),
t.Null()
]),
from: t.Date(),
to: t.Date()
})

export type FunctionSourceLocation = Static<typeof FunctionSourceLocation>
export const FunctionSourceLocation = t.Object({
path: t.Union([
t.String(),
t.Null()
])
})

export type GithubInstallationRepo = Static<typeof GithubInstallationRepo>
export const GithubInstallationRepo = t.Object({
github_installation_id: t.String(),
account_login: t.String(),
full_name: t.String(),
default_branch: t.Union([
t.String(),
t.Null()
])
})

export type GithubAccountType = Static<typeof GithubAccountType>
export const GithubAccountType = t.Union([
t.Literal('Organization'),
t.Literal('User')
])

export type GithubInstallationSummary = Static<typeof GithubInstallationSummary>
export const GithubInstallationSummary = t.Object({
id: t.String(),
account_login: t.String(),
account_type: GithubAccountType,
avatar_url: t.Union([
t.String(),
t.Null()
])
})

type GithubRepoLicense = Static<typeof GithubRepoLicense>
const GithubRepoLicense = t.Object({
key: t.String(),
name: t.String(),
url: t.Union([
t.String(),
t.Null()
]),
spdx_id: t.Union([
t.String(),
t.Null()
]),
node_id: t.String(),
html_url: t.Optional(t.String())
})

type GithubRepoOwner = Static<typeof GithubRepoOwner>
const GithubRepoOwner = t.Object({
name: t.Optional(t.Union([
t.String(),
t.Null()
])),
email: t.Optional(t.Union([
t.String(),
t.Null()
])),
login: t.String(),
id: t.Number(),
node_id: t.String(),
avatar_url: t.String(),
gravatar_id: t.Union([
t.String(),
t.Null()
]),
url: t.String(),
html_url: t.String(),
followers_url: t.String(),
following_url: t.String(),
gists_url: t.String(),
starred_url: t.String(),
subscriptions_url: t.String(),
organizations_url: t.String(),
repos_url: t.String(),
events_url: t.String(),
received_events_url: t.String(),
type: t.String(),
site_admin: t.Boolean(),
starred_at: t.Optional(t.String()),
user_view_type: t.Optional(t.String())
})

type GithubRepoPermissions = Static<typeof GithubRepoPermissions>
const GithubRepoPermissions = t.Object({
admin: t.Boolean(),
pull: t.Boolean(),
triage: t.Optional(t.Boolean()),
push: t.Boolean(),
maintain: t.Optional(t.Boolean())
})

type GithubRepoCodeSearchIndexStatus = Static<typeof GithubRepoCodeSearchIndexStatus>
const GithubRepoCodeSearchIndexStatus = t.Object({
lexical_search_ok: t.Optional(t.Boolean()),
lexical_commit_sha: t.Optional(t.String())
})

export type GithubRepo = Static<typeof GithubRepo>
export const GithubRepo = t.Object({
id: t.Number(),
node_id: t.String(),
name: t.String(),
full_name: t.String(),
license: t.Union([
GithubRepoLicense,
t.Null()
]),
forks: t.Number(),
permissions: t.Optional(GithubRepoPermissions),
owner: GithubRepoOwner,
private: t.Boolean(),
html_url: t.String(),
description: t.Union([
t.String(),
t.Null()
]),
fork: t.Boolean(),
url: t.String(),
archive_url: t.String(),
assignees_url: t.String(),
blobs_url: t.String(),
branches_url: t.String(),
collaborators_url: t.String(),
comments_url: t.String(),
commits_url: t.String(),
compare_url: t.String(),
contents_url: t.String(),
contributors_url: t.String(),
deployments_url: t.String(),
downloads_url: t.String(),
events_url: t.String(),
forks_url: t.String(),
git_commits_url: t.String(),
git_refs_url: t.String(),
git_tags_url: t.String(),
git_url: t.String(),
issue_comment_url: t.String(),
issue_events_url: t.String(),
issues_url: t.String(),
keys_url: t.String(),
labels_url: t.String(),
languages_url: t.String(),
merges_url: t.String(),
milestones_url: t.String(),
notifications_url: t.String(),
pulls_url: t.String(),
releases_url: t.String(),
ssh_url: t.String(),
stargazers_url: t.String(),
statuses_url: t.String(),
subscribers_url: t.String(),
subscription_url: t.String(),
tags_url: t.String(),
teams_url: t.String(),
trees_url: t.String(),
clone_url: t.String(),
mirror_url: t.Union([
t.String(),
t.Null()
]),
hooks_url: t.String(),
svn_url: t.String(),
homepage: t.Union([
t.String(),
t.Null()
]),
language: t.Union([
t.String(),
t.Null()
]),
forks_count: t.Number(),
stargazers_count: t.Number(),
watchers_count: t.Number(),
size: t.Number(),
default_branch: t.String(),
open_issues_count: t.Number(),
is_template: t.Optional(t.Boolean()),
topics: t.Optional(t.Array(t.String())),
has_issues: t.Boolean(),
has_projects: t.Boolean(),
has_wiki: t.Boolean(),
has_pages: t.Boolean(),
has_downloads: t.Boolean(),
has_discussions: t.Optional(t.Boolean()),
archived: t.Boolean(),
disabled: t.Boolean(),
visibility: t.Optional(t.String()),
pushed_at: t.Union([
t.String(),
t.Null()
]),
created_at: t.Union([
t.String(),
t.Null()
]),
updated_at: t.Union([
t.String(),
t.Null()
]),
allow_rebase_merge: t.Optional(t.Boolean()),
temp_clone_token: t.Optional(t.String()),
allow_squash_merge: t.Optional(t.Boolean()),
allow_auto_merge: t.Optional(t.Boolean()),
delete_branch_on_merge: t.Optional(t.Boolean()),
allow_update_branch: t.Optional(t.Boolean()),
use_squash_pr_title_as_default: t.Optional(t.Boolean()),
squash_merge_commit_title: t.Optional(t.Union([
t.Literal('PR_TITLE'),
t.Literal('COMMIT_OR_PR_TITLE')
])),
squash_merge_commit_message: t.Optional(t.Union([
t.Literal('PR_BODY'),
t.Literal('COMMIT_MESSAGES'),
t.Literal('BLANK')
])),
merge_commit_title: t.Optional(t.Union([
t.Literal('PR_TITLE'),
t.Literal('MERGE_MESSAGE')
])),
merge_commit_message: t.Optional(t.Union([
t.Literal('PR_BODY'),
t.Literal('PR_TITLE'),
t.Literal('BLANK')
])),
allow_merge_commit: t.Optional(t.Boolean()),
allow_forking: t.Optional(t.Boolean()),
web_commit_signoff_required: t.Optional(t.Boolean()),
open_issues: t.Number(),
watchers: t.Number(),
master_branch: t.Optional(t.String()),
starred_at: t.Optional(t.String()),
anonymous_access_enabled: t.Optional(t.Boolean()),
code_search_index_status: t.Optional(GithubRepoCodeSearchIndexStatus)
})

export type IngestEvent = Static<typeof IngestEvent>
export const IngestEvent = t.Object({
type: t.String(),
message: t.String(),
stack_frames: t.Array(StackFrame),
code: t.Optional(t.Union([
t.String(),
t.Null()
])),
occurred_at: t.String(),
environment: Environment,
origin: t.Literal('server'),
resolution: t.Union([
t.Literal('exact'),
t.Literal('partial'),
t.Literal('none')
]),
release: t.String(),
request: t.Optional(t.Object({
method: t.Optional(t.Union([
t.String(),
t.Null()
])),
route: t.Optional(t.Union([
t.String(),
t.Null()
])),
status: t.Optional(t.Union([
t.Number(),
t.Null()
]))
})),
runtime_state: t.Optional(RuntimeExecutionState),
grouping_ref: t.Optional(t.String())
})

export type IngestSummary = Static<typeof IngestSummary>
export const IngestSummary = t.Object({
count: t.Number(),
window_start: t.String(),
window_end: t.String(),
type: t.String(),
message: t.String(),
stack_frames: t.Array(StackFrame),
code: t.Optional(t.Union([
t.String(),
t.Null()
])),
environment: Environment,
origin: t.Literal('server'),
resolution: t.Union([
t.Literal('exact'),
t.Literal('partial'),
t.Literal('none')
]),
release: t.String(),
grouping_ref: t.Optional(t.String()),
request: t.Optional(t.Object({
method: t.Optional(t.Union([
t.String(),
t.Null()
])),
route: t.Optional(t.Union([
t.String(),
t.Null()
]))
}))
})

export type InvestigationActionResultSchema = Static<typeof InvestigationActionResultSchema>
export const InvestigationActionResultSchema = t.Object({
message: t.String(),
warning: t.Optional(t.String()),
prUrl: t.Optional(t.String()),
prNumber: t.Optional(t.Number()),
prRevisionId: t.Optional(t.String()),
stateChanged: t.Optional(t.Boolean())
})

export type InvestigationChangesSchema = Static<typeof InvestigationChangesSchema>
export const InvestigationChangesSchema = t.Object({
patch: t.String(),
revisionId: t.Union([
t.String(),
t.Null()
])
})

export type InvestigationDetailGroup = Static<typeof InvestigationDetailGroup>
export const InvestigationDetailGroup = t.Object({
id: t.String(),
headline: t.Union([
t.String(),
t.Null()
]),
resolution_state: ResolutionState
})

export type InvestigationDetailSchema = Static<typeof InvestigationDetailSchema>
export const InvestigationDetailSchema = t.Object({
id: t.String(),
project_id: t.String(),
github_repo_full_name: t.Union([
t.String(),
t.Null()
]),
status: InvestigationStatus,
confidence: t.Union([
InvestigationConfidence,
t.Null()
]),
error_group: InvestigationDetailGroup,
fix_pr_number: t.Union([
t.Number(),
t.Null()
]),
fix_pr_revision_id: t.Union([
t.String(),
t.Null()
]),
fix_pr_url: t.Union([
t.String(),
t.Null()
]),
is_tip: t.Boolean(),
latest_investigation_id: t.String(),
remediation_type: t.Union([
RemediationType,
t.Null()
])
})

export type InvestigationSessionStatus = Static<typeof InvestigationSessionStatus>
export const InvestigationSessionStatus = t.Union([
t.Object({
type: t.Literal('idle')
}),
t.Object({
type: t.Literal('busy')
}),
t.Object({
type: t.Literal('retry'),
attempt: t.Number(),
message: t.String(),
next: t.Number()
})
])

export type ConversationRevisionSchema = Static<typeof ConversationRevisionSchema>
export const ConversationRevisionSchema = t.Union([
t.Object({
id: t.String(),
conversation_id: t.String(),
message_id: t.String(),
position: t.String(),
created_at: t.Date(),
kind: t.Literal("report"),
content: t.Object({
version: t.Literal(1),
report: t.Union([
t.Object({
status: t.Union([
t.Literal("resolved"),
t.Literal("partially_resolved"),
t.Literal("unresolved")
]),
patch_summary: t.Union([
t.String(),
t.Null()
]),
diagnosis: t.Object({
summary: t.String(),
mechanism: t.String(),
origin: t.Union([
t.String(),
t.Null()
]),
evidence: t.Array(t.Object({
type: t.Union([
t.Literal("source"),
t.Literal("production"),
t.Literal("sandbox")
]),
description: t.String(),
reference: t.String()
})),
unresolved: t.Array(t.Object({
question: t.String(),
missing_fact: t.String()
}))
}),
remediation: t.Union([
t.Object({
type: t.Literal("code_fix"),
summary: t.String()
}),
t.Object({
type: t.Union([
t.Literal("operational"),
t.Literal("external"),
t.Literal("none")
]),
summary: t.String()
})
])
}),
t.Null()
])
})
}),
t.Object({
id: t.String(),
conversation_id: t.String(),
message_id: t.String(),
position: t.String(),
created_at: t.Date(),
kind: t.Literal("fix"),
content: t.Object({
version: t.Literal(1),
patch: t.String(),
base_sha: t.String()
})
})
])

export type InvestigationSessionSchema = Static<typeof InvestigationSessionSchema>
export const InvestigationSessionSchema = t.Object({
conversationId: t.String(),
messages: t.Array(ConversationMessageSchema),
revisions: t.Array(ConversationRevisionSchema),
before: t.Union([
t.String(),
t.Null()
]),
workspaceReady: t.Boolean(),
status: InvestigationSessionStatus,
readOnly: t.Boolean(),
canSendMessage: t.Boolean()
})

export type ConversationPart = Static<typeof ConversationPart>
export const ConversationPart = t.Union([
t.Object({
id: t.String(),
type: t.Literal("text"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("reasoning"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("tool"),
name: t.String(),
kind: t.Union([
t.Literal("file"),
t.Literal("search"),
t.Literal("command"),
t.Literal("patch"),
t.Literal("other")
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
title: t.String(),
path: t.Union([
t.String(),
t.Null()
]),
command: t.Union([
t.String(),
t.Null()
]),
pattern: t.Union([
t.String(),
t.Null()
]),
exit_code: t.Union([
t.Number(),
t.Null()
]),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("todos"),
name: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
items: t.Array(t.Object({
content: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("completed"),
t.Literal("cancelled"),
t.Literal("in_progress")
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("diff"),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("report"),
revision_id: t.String(),
fix_revision_id: t.Union([
t.String(),
t.Null()
]),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("fix"),
revision_id: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("unknown"),
kind: t.String(),
payload: t.Record(t.String(), t.Unknown()),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
})
])

export type InvestigationSessionEvent = Static<typeof InvestigationSessionEvent>
export const InvestigationSessionEvent = t.Union([
t.Object({
type: t.Literal('session.snapshot'),
properties: InvestigationSessionSchema
}),
t.Object({
type: t.Literal('message.updated'),
properties: t.Object({
message: ConversationMessageSchema
})
}),
t.Object({
type: t.Literal('message.part.updated'),
properties: t.Object({
messageId: t.String(),
part: ConversationPart
})
}),
t.Object({
type: t.Literal('message.part.removed'),
properties: t.Object({
messageId: t.String(),
partId: t.String()
})
}),
t.Object({
type: t.Literal('message.text.delta'),
properties: t.Object({
messageId: t.String(),
partId: t.String(),
delta: t.String()
})
}),
t.Object({
type: t.Literal('session.status'),
properties: t.Object({
status: InvestigationSessionStatus
})
}),
t.Object({
type: t.Literal('session.idle'),
properties: t.Record(t.String(), t.Never())
})
])

export type InviteDetails = Static<typeof InviteDetails>
export const InviteDetails = t.Object({
id: t.String(),
email: t.String(),
role: t.Union([
t.String(),
t.Null()
]),
organizationName: t.String(),
organizationSlug: t.String(),
expiresAt: t.String()
})

export type InviteScenario = Static<typeof InviteScenario>
export const InviteScenario = t.Union([
t.Object({
type: t.Literal('invalid')
}),
t.Object({
type: t.Literal('expired')
}),
t.Object({
type: t.Literal('already_accepted')
}),
t.Object({
type: t.Literal('cancelled')
}),
t.Object({
type: t.Literal('wrong_account'),
loggedInEmail: t.String(),
inviteEmail: t.String(),
invitation: InviteDetails
}),
t.Object({
type: t.Literal('needs_login'),
accountExists: t.Boolean(),
invitation: InviteDetails
}),
t.Object({
type: t.Literal('already_member'),
organizationSlug: t.String()
})
])

export type InvitationStatus = Static<typeof InvitationStatus>
export const InvitationStatus = t.Union([
t.Literal('pending'),
t.Literal('accepted'),
t.Literal('rejected'),
t.Literal('canceled')
])

export type McpConsentContext = Static<typeof McpConsentContext>
export const McpConsentContext = t.Union([
t.Object({
type: t.Literal('invalid')
}),
t.Object({
type: t.Literal('ready'),
account: t.Object({
email: t.String(),
name: t.String()
}),
client: t.Object({
name: t.Union([
t.String(),
t.Null()
]),
redirectHost: t.String(),
logoUri: t.Union([
t.String(),
t.Null()
])
}),
canRead: t.Boolean(),
canWrite: t.Boolean(),
continuedAccess: t.Boolean()
})
])

export type IntegrationSummary = Static<typeof IntegrationSummary>
export const IntegrationSummary = t.Object({
connected: t.Boolean(),
count: t.Number()
})

export type OrgIntegrationsSummary = Static<typeof OrgIntegrationsSummary>
export const OrgIntegrationsSummary = t.Object({
github: IntegrationSummary,
discord: IntegrationSummary,
slack: IntegrationSummary
})

export type BillingPlan = Static<typeof BillingPlan>
export const BillingPlan = t.Union([
t.Object({
name: t.Readonly(t.Literal("free")),
displayName: t.Readonly(t.Literal("Free")),
monthlyPriceUsd: t.Readonly(t.Literal(0)),
includedUsageUsd: t.Readonly(t.Literal(1)),
includedMetricsBytes: t.Readonly(t.Number()),
recordingRetentionDays: t.Readonly(t.Literal(1)),
recordingQuotaPerPeriod: t.Readonly(t.Literal(10)),
metricsMinuteRetentionDays: t.Readonly(t.Literal(1)),
metricsDailyRetentionDays: t.Readonly(t.Literal(7))
}),
t.Object({
name: t.Readonly(t.Literal("pro")),
displayName: t.Readonly(t.Literal("Pro")),
monthlyPriceUsd: t.Readonly(t.Literal(29)),
includedUsageUsd: t.Readonly(t.Literal(10)),
stripeLookupKey: t.Readonly(t.Literal("rasputin_pro_monthly_v2")),
includedMetricsBytes: t.Readonly(t.Number()),
recordingRetentionDays: t.Readonly(t.Literal(7)),
recordingQuotaPerPeriod: t.Readonly(t.Literal(100)),
metricsMinuteRetentionDays: t.Readonly(t.Literal(7)),
metricsDailyRetentionDays: t.Readonly(t.Literal(30))
}),
t.Object({
name: t.Readonly(t.Literal("scale")),
displayName: t.Readonly(t.Literal("Scale")),
monthlyPriceUsd: t.Readonly(t.Literal(99)),
includedUsageUsd: t.Readonly(t.Literal(40)),
stripeLookupKey: t.Readonly(t.Literal("rasputin_scale_monthly")),
includedMetricsBytes: t.Readonly(t.Number()),
recordingRetentionDays: t.Readonly(t.Literal(14)),
recordingQuotaPerPeriod: t.Readonly(t.Literal(1000)),
metricsMinuteRetentionDays: t.Readonly(t.Literal(14)),
metricsDailyRetentionDays: t.Readonly(t.Literal(90))
})
])

export type BillingPlanName = Static<typeof BillingPlanName>
export const BillingPlanName = t.Index(BillingPlan, t.Literal('name'))

export type OrganizationBillingPlanSchema = Static<typeof OrganizationBillingPlanSchema>
export const OrganizationBillingPlanSchema = t.Object({
usageExempt: t.Boolean(),
entitled: t.Boolean(),
plan: BillingPlanName,
stripeSubscriptionId: t.Union([
t.String(),
t.Null()
]),
stripeScheduleId: t.Union([
t.String(),
t.Null()
])
})

export type OrganizationIntegrationKind = Static<typeof OrganizationIntegrationKind>
export const OrganizationIntegrationKind = t.Union([
t.Literal('github'),
t.Literal('discord'),
t.Literal('slack')
])

export type OrganizationToolkitConnectionSummary = Static<typeof OrganizationToolkitConnectionSummary>
export const OrganizationToolkitConnectionSummary = t.Object({
id: t.String(),
toolkit_slug: t.String(),
display_name: t.String(),
toolkit_name: t.String(),
description: t.Union([
t.String(),
t.Null()
]),
logo_url: t.Union([
t.String(),
t.Null()
])
})

export type OrganizationUsageSchema = Static<typeof OrganizationUsageSchema>
export const OrganizationUsageSchema = t.Object({
usageExempt: t.Boolean(),
entitled: t.Boolean(),
plan: BillingPlanName,
subscriptionStatus: t.Union([
t.String(),
t.Null()
]),
stripeSubscriptionId: t.Union([
t.String(),
t.Null()
]),
stripeScheduleId: t.Union([
t.String(),
t.Null()
]),
includedUsd: t.Number(),
topupUsd: t.Number(),
investigationUsd: t.Number(),
conversationUsd: t.Number(),
sandboxUsd: t.Number(),
spentUsd: t.Number(),
remainingUsd: t.Number(),
includedAvailableUsd: t.Number(),
purchasedAvailableUsd: t.Number(),
periodStart: t.Union([
t.Date(),
t.Null()
]),
periodEnd: t.Union([
t.Date(),
t.Null()
]),
cancelAtPeriodEnd: t.Boolean(),
canManageBilling: t.Boolean(),
storageUsedBytes: t.Number(),
storageIncludedBytes: t.Number(),
storagePaused: t.Boolean(),
storageSpendLimitUsd: t.Union([
t.Number(),
t.Null()
]),
storageEstimatedOverageUsd: t.Number(),
recordingsCaptured: t.Number(),
recordingQuota: t.Union([
t.Number(),
t.Null()
]),
metricsMinuteRetentionDays: t.Number(),
metricsDailyRetentionDays: t.Number(),
recordingRetentionDays: t.Number()
})

export type ProjectApiKeySummary = Static<typeof ProjectApiKeySummary>
export const ProjectApiKeySummary = t.Object({
id: t.String(),
name: t.String(),
created_at: t.Date()
})

export type ProjectLatestDeploy = Static<typeof ProjectLatestDeploy>
export const ProjectLatestDeploy = t.Object({
id: t.String(),
release: t.String(),
environment: Environment,
first_seen_at: t.Date()
})

export type ProjectContext = Static<typeof ProjectContext>
export const ProjectContext = t.Object({
github_repo_full_name: t.Union([
t.String(),
t.Null()
]),
latest_deploys: t.Array(ProjectLatestDeploy)
})

export type ProjectDsnSummary = Static<typeof ProjectDsnSummary>
export const ProjectDsnSummary = t.Object({
id: t.String(),
dsn: t.String(),
created_at: t.Date()
})

export type ProjectSettings = Static<typeof ProjectSettings>
export const ProjectSettings = t.Object({
allowed_origins: t.Array(t.String())
})

export type ProjectToolkitBindingSummary = Static<typeof ProjectToolkitBindingSummary>
export const ProjectToolkitBindingSummary = t.Object({
id: t.String(),
organization_toolkit_connection_id: t.String(),
toolkit_slug: t.String(),
display_name: t.String()
})

export type PublicFeatures = Static<typeof PublicFeatures>
export const PublicFeatures = t.Object({
googleSignIn: t.Boolean(),
email: t.Boolean(),
stripe: t.Boolean(),
sandboxInvestigations: t.Boolean(),
slack: t.Boolean(),
discord: t.Boolean(),
composio: t.Boolean(),
posthog: t.Boolean(),
dogfooding: t.Boolean()
})

export type RepoScanReport = Static<typeof RepoScanReport>
export const RepoScanReport = t.Object({
version: t.Literal(1),
monorepo: t.Boolean(),
packageManager: t.Union([
t.Object({
value: t.Union([
t.Literal("bun"),
t.Literal("npm"),
t.Literal("pnpm"),
t.Literal("yarn")
]),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
apps: t.Array(t.Object({
name: t.String(),
path: t.String(),
verdict: t.Union([
t.Literal("supported"),
t.Literal("not_supported"),
t.Literal("unclear")
]),
findings: t.Array(t.Object({
severity: t.Union([
t.Literal("blocker"),
t.Literal("caveat")
]),
message: t.String()
})),
runtime: t.Union([
t.Object({
value: t.Object({
name: t.String(),
version: t.Union([
t.String(),
t.Null()
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
frameworks: t.Array(t.Object({
value: t.Object({
name: t.String(),
version: t.Union([
t.String(),
t.Null()
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
})),
startCommand: t.Union([
t.Object({
value: t.String(),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
build: t.Union([
t.Object({
value: t.Object({
tool: t.String(),
output: t.Union([
t.Literal("source"),
t.Literal("unbundled"),
t.Literal("bundled")
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
deployment: t.Union([
t.Object({
value: t.Union([
t.Literal("serverless"),
t.Literal("long_running")
]),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
observability: t.Array(t.Object({
value: t.String(),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
})),
sourceRoots: t.Array(t.String()),
agentNotes: t.Array(t.String()),
setup: t.Union([
t.Object({
integration: t.Union([
t.Literal("node"),
t.Literal("elysia"),
t.Literal("express"),
t.Literal("fastify"),
t.Literal("hono"),
t.Literal("koa"),
t.Literal("sveltekit")
]),
method: t.Union([
t.Literal("bun_preload"),
t.Literal("node_preload"),
t.Literal("compiled_output"),
t.Literal("vite_plugin"),
t.Literal("bundler_plugin"),
t.Literal("esbuild_plugin")
])
}),
t.Null()
]),
functions: t.Union([
t.Object({
total: t.Number(),
instrumentable: t.Number(),
skippedByReason: t.Record(t.String(), t.Number())
}),
t.Null()
])
}))
})

export type RepoScanPage = Static<typeof RepoScanPage>
export const RepoScanPage = t.Object({
slug: t.String(),
name: t.String(),
logo_url: t.Union([
t.String(),
t.Null()
]),
repository: t.String(),
commit_sha: t.String(),
sdk_version: t.String(),
scanned_at: t.Date(),
published_at: t.Union([
t.Date(),
t.Null()
]),
report: RepoScanReport
})

export type SlackInstallationSummary = Static<typeof SlackInstallationSummary>
export const SlackInstallationSummary = t.Object({
id: t.String(),
team_id: t.String(),
team_name: t.String()
})

type ToolkitTool = Static<typeof ToolkitTool>
const ToolkitTool = t.Object({
name: t.String(),
description: t.String()
})

type ToolkitToolGroup = Static<typeof ToolkitToolGroup>
const ToolkitToolGroup = t.Object({
name: t.String(),
tools: t.Array(ToolkitTool)
})

export type ToolkitCapabilities = Static<typeof ToolkitCapabilities>
export const ToolkitCapabilities = t.Object({
groups: t.Array(ToolkitToolGroup),
total: t.Number()
})

export type ToolkitCatalogItem = Static<typeof ToolkitCatalogItem>
export const ToolkitCatalogItem = t.Object({
slug: t.String(),
name: t.String(),
description: t.Union([
t.String(),
t.Null()
]),
logo_url: t.Union([
t.String(),
t.Null()
])
})

export type OrganizationSchema = Static<typeof OrganizationSchema>
export const OrganizationSchema = t.Object({
id: t.String(),
name: t.String(),
slug: t.String(),
logo: t.Union([
t.String(),
t.Null()
]),
createdAt: t.Date(),
metadata: t.Union([
t.String(),
t.Null()
]),
onboarding_completed_at: t.Union([
t.Date(),
t.Null()
]),
usage_exempt: t.Boolean(),
stripeCustomerId: t.Union([
t.String(),
t.Null()
])
})

export type UserWithOrganization = Static<typeof UserWithOrganization>
export const UserWithOrganization = t.Intersect([
UserSchema,
t.Object({
organization: t.Optional(OrganizationSchema)
})
])

export type PaidBillingPlan = Static<typeof PaidBillingPlan>
export const PaidBillingPlan = t.Union([
t.Object({
name: t.Readonly(t.Literal("pro")),
displayName: t.Readonly(t.Literal("Pro")),
monthlyPriceUsd: t.Readonly(t.Literal(29)),
includedUsageUsd: t.Readonly(t.Literal(10)),
stripeLookupKey: t.Readonly(t.Literal("rasputin_pro_monthly_v2")),
includedMetricsBytes: t.Readonly(t.Number()),
recordingRetentionDays: t.Readonly(t.Literal(7)),
recordingQuotaPerPeriod: t.Readonly(t.Literal(100)),
metricsMinuteRetentionDays: t.Readonly(t.Literal(7)),
metricsDailyRetentionDays: t.Readonly(t.Literal(30))
}),
t.Object({
name: t.Readonly(t.Literal("scale")),
displayName: t.Readonly(t.Literal("Scale")),
monthlyPriceUsd: t.Readonly(t.Literal(99)),
includedUsageUsd: t.Readonly(t.Literal(40)),
stripeLookupKey: t.Readonly(t.Literal("rasputin_scale_monthly")),
includedMetricsBytes: t.Readonly(t.Number()),
recordingRetentionDays: t.Readonly(t.Literal(14)),
recordingQuotaPerPeriod: t.Readonly(t.Literal(1000)),
metricsMinuteRetentionDays: t.Readonly(t.Literal(14)),
metricsDailyRetentionDays: t.Readonly(t.Literal(90))
})
])

export type BillingBlockCode = Static<typeof BillingBlockCode>
export const BillingBlockCode = t.Literal("insufficient_usage")

export type FunctionMetricsMeasurementFormat = Static<typeof FunctionMetricsMeasurementFormat>
export const FunctionMetricsMeasurementFormat = t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
])

export type JsonLdKind = Static<typeof JsonLdKind>
export const JsonLdKind = t.Union([
t.Literal('home'),
t.Literal('pricing'),
t.Literal('docsIndex'),
t.Literal('techArticle'),
t.Literal('blogIndex')
])

export type LlmsGroup = Static<typeof LlmsGroup>
export const LlmsGroup = t.Union([
t.Literal('product'),
t.Literal('sdk'),
t.Literal('recorder'),
t.Literal('errors'),
t.Literal('security'),
t.Literal('blog'),
t.Literal('optional')
])

export type PageHead = Static<typeof PageHead>
export const PageHead = t.Object({
title: t.String(),
description: t.String(),
jsonLd: t.Optional(JsonLdKind),
markdown: t.Optional(t.Boolean()),
llms: t.Optional(t.Object({
group: LlmsGroup,
label: t.Optional(t.String()),
description: t.Optional(t.String())
}))
})

export type AccountSchema = Static<typeof AccountSchema>
export const AccountSchema = t.Object({
id: t.String(),
accountId: t.String(),
providerId: t.String(),
userId: t.String(),
accessToken: t.Union([
t.String(),
t.Null()
]),
refreshToken: t.Union([
t.String(),
t.Null()
]),
idToken: t.Union([
t.String(),
t.Null()
]),
accessTokenExpiresAt: t.Union([
t.Date(),
t.Null()
]),
refreshTokenExpiresAt: t.Union([
t.Date(),
t.Null()
]),
scope: t.Union([
t.String(),
t.Null()
]),
password: t.Union([
t.String(),
t.Null()
]),
createdAt: t.Date(),
updatedAt: t.Date()
})

export type AlertMessageProvider = Static<typeof AlertMessageProvider>
export const AlertMessageProvider = t.Union([
t.Literal("discord"),
t.Literal("slack")
])

export type AlertMessageKind = Static<typeof AlertMessageKind>
export const AlertMessageKind = t.Union([
t.Literal("error_alert"),
t.Literal("investigation_result")
])

export type AlertMessageSchema = Static<typeof AlertMessageSchema>
export const AlertMessageSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
provider: t.Union([
t.Literal("discord"),
t.Literal("slack")
]),
kind: t.Union([
t.Literal("error_alert"),
t.Literal("investigation_result")
]),
error_group_id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
channel_id: t.String(),
message_id: t.String(),
parent_message_id: t.Union([
t.String(),
t.Null()
]),
body: t.String(),
created_at: t.Date(),
updated_at: t.Date()
})

export type CodeSnippetSchema = Static<typeof CodeSnippetSchema>
export const CodeSnippetSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
release: t.String(),
path: t.String(),
target_line: t.Number(),
start_line: t.Number(),
end_line: t.Number(),
content: t.Union([
t.String(),
t.Null()
]),
fetched_at: t.Date(),
expires_at: t.Date(),
created_at: t.Date()
})

export type ConversationMessageRole = Static<typeof ConversationMessageRole>
export const ConversationMessageRole = t.Union([
t.Literal("user"),
t.Literal("assistant"),
t.Literal("system")
])

export type ConversationSenderType = Static<typeof ConversationSenderType>
export const ConversationSenderType = t.Union([
t.Literal("user"),
t.Literal("system"),
t.Literal("agent")
])

export type ConversationMessageStatus = Static<typeof ConversationMessageStatus>
export const ConversationMessageStatus = t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("completed"),
t.Literal("failed"),
t.Literal("cancelled")
])

export type ConversationContent = Static<typeof ConversationContent>
export const ConversationContent = t.Object({
version: t.Literal(1),
parts: t.Array(t.Union([
t.Object({
id: t.String(),
type: t.Literal("text"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("reasoning"),
text: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("tool"),
name: t.String(),
kind: t.Union([
t.Literal("file"),
t.Literal("search"),
t.Literal("command"),
t.Literal("patch"),
t.Literal("other")
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
title: t.String(),
path: t.Union([
t.String(),
t.Null()
]),
command: t.Union([
t.String(),
t.Null()
]),
pattern: t.Union([
t.String(),
t.Null()
]),
exit_code: t.Union([
t.Number(),
t.Null()
]),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("todos"),
name: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
items: t.Array(t.Object({
content: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("completed"),
t.Literal("cancelled"),
t.Literal("in_progress")
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("diff"),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("report"),
revision_id: t.String(),
fix_revision_id: t.Union([
t.String(),
t.Null()
]),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("fix"),
revision_id: t.String(),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
}),
t.Object({
id: t.String(),
type: t.Literal("unknown"),
kind: t.String(),
payload: t.Record(t.String(), t.Unknown()),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
})
]))
})

export type ConversationTodo = Static<typeof ConversationTodo>
export const ConversationTodo = t.Object({
content: t.String(),
status: t.Union([
t.Literal("pending"),
t.Literal("completed"),
t.Literal("cancelled"),
t.Literal("in_progress")
])
})

export type ConversationToolPart = Static<typeof ConversationToolPart>
export const ConversationToolPart = t.Object({
id: t.String(),
type: t.Literal("tool"),
name: t.String(),
kind: t.Union([
t.Literal("file"),
t.Literal("search"),
t.Literal("command"),
t.Literal("patch"),
t.Literal("other")
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
]),
title: t.String(),
path: t.Union([
t.String(),
t.Null()
]),
command: t.Union([
t.String(),
t.Null()
]),
pattern: t.Union([
t.String(),
t.Null()
]),
exit_code: t.Union([
t.Number(),
t.Null()
]),
files: t.Array(t.Object({
path: t.String(),
patch: t.String(),
additions: t.Union([
t.Number(),
t.Null()
]),
deletions: t.Union([
t.Number(),
t.Null()
])
})),
details: t.Object({
input: t.Record(t.String(), t.Unknown()),
output: t.String(),
error: t.Union([
t.String(),
t.Null()
]),
metadata: t.Record(t.String(), t.Unknown())
}),
source: t.Optional(t.Union([
t.Object({
message_id: t.String(),
part_id: t.String()
}),
t.Undefined()
]))
})

export type ConversationToolStatus = Static<typeof ConversationToolStatus>
export const ConversationToolStatus = t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("failed"),
t.Literal("unknown"),
t.Literal("succeeded")
])

export type ConversationReportRevision = Static<typeof ConversationReportRevision>
export const ConversationReportRevision = t.Object({
id: t.String(),
conversation_id: t.String(),
message_id: t.String(),
position: t.String(),
created_at: t.Date(),
kind: t.Literal("report"),
content: t.Object({
version: t.Literal(1),
report: t.Union([
t.Object({
status: t.Union([
t.Literal("resolved"),
t.Literal("partially_resolved"),
t.Literal("unresolved")
]),
patch_summary: t.Union([
t.String(),
t.Null()
]),
diagnosis: t.Object({
summary: t.String(),
mechanism: t.String(),
origin: t.Union([
t.String(),
t.Null()
]),
evidence: t.Array(t.Object({
type: t.Union([
t.Literal("source"),
t.Literal("production"),
t.Literal("sandbox")
]),
description: t.String(),
reference: t.String()
})),
unresolved: t.Array(t.Object({
question: t.String(),
missing_fact: t.String()
}))
}),
remediation: t.Union([
t.Object({
type: t.Literal("code_fix"),
summary: t.String()
}),
t.Object({
type: t.Union([
t.Literal("operational"),
t.Literal("external"),
t.Literal("none")
]),
summary: t.String()
})
])
}),
t.Null()
])
})
})

export type ConversationFixRevision = Static<typeof ConversationFixRevision>
export const ConversationFixRevision = t.Object({
id: t.String(),
conversation_id: t.String(),
message_id: t.String(),
position: t.String(),
created_at: t.Date(),
kind: t.Literal("fix"),
content: t.Object({
version: t.Literal(1),
patch: t.String(),
base_sha: t.String()
})
})

export type ConversationFixContent = Static<typeof ConversationFixContent>
export const ConversationFixContent = t.Object({
version: t.Literal(1),
patch: t.String(),
base_sha: t.String()
})

export type InvestigationResult = Static<typeof InvestigationResult>
export const InvestigationResult = t.Object({
status: t.Union([
t.Literal("resolved"),
t.Literal("partially_resolved"),
t.Literal("unresolved")
]),
patch_summary: t.Union([
t.String(),
t.Null()
]),
diagnosis: t.Object({
summary: t.String(),
mechanism: t.String(),
origin: t.Union([
t.String(),
t.Null()
]),
evidence: t.Array(t.Object({
type: t.Union([
t.Literal("source"),
t.Literal("production"),
t.Literal("sandbox")
]),
description: t.String(),
reference: t.String()
})),
unresolved: t.Array(t.Object({
question: t.String(),
missing_fact: t.String()
}))
}),
remediation: t.Union([
t.Object({
type: t.Literal("code_fix"),
summary: t.String()
}),
t.Object({
type: t.Union([
t.Literal("operational"),
t.Literal("external"),
t.Literal("none")
]),
summary: t.String()
})
])
})

export type ConversationArtifacts = Static<typeof ConversationArtifacts>
export const ConversationArtifacts = t.Object({
report: t.Union([
InvestigationResult,
t.Null()
]),
fix: ConversationFixContent
})

export type ConversationSchema = Static<typeof ConversationSchema>
export const ConversationSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.Union([
t.String(),
t.Null()
]),
created_by_user_id: t.Union([
t.String(),
t.Null()
]),
agent_key: t.String(),
title: t.Union([
t.String(),
t.Null()
]),
status: t.Union([
t.Literal("open"),
t.Literal("closed")
]),
boxd_machine_id: t.Union([
t.String(),
t.Null()
]),
opencode_server_url: t.Union([
t.String(),
t.Null()
]),
opencode_session_id: t.Union([
t.String(),
t.Null()
]),
opencode_version: t.Union([
t.String(),
t.Null()
]),
composio_session_id: t.Union([
t.String(),
t.Null()
]),
composio_mcp_url: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
updated_at: t.Date(),
closed_at: t.Union([
t.Date(),
t.Null()
])
})

export type ConversationStatus = Static<typeof ConversationStatus>
export const ConversationStatus = t.Union([
t.Literal("open"),
t.Literal("closed")
])

export type DeploySchema = Static<typeof DeploySchema>
export const DeploySchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
release: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
first_seen_at: t.Date(),
created_at: t.Date(),
notified_at: t.Union([
t.Date(),
t.Null()
])
})

export type DiscordGuildConnectionSchema = Static<typeof DiscordGuildConnectionSchema>
export const DiscordGuildConnectionSchema = t.Object({
id: t.String(),
organization_id: t.String(),
guild_id: t.BigInt(),
created_at: t.Date(),
updated_at: t.Date()
})

export type ErrorGroupEventSchema = Static<typeof ErrorGroupEventSchema>
export const ErrorGroupEventSchema = t.Union([
t.Object({
id: t.String(),
organization_id: t.String(),
error_group_id: t.String(),
created_at: t.Date(),
type: t.Literal("fix_deployed"),
investigation_id: t.Union([
t.String(),
t.Null()
]),
payload: t.Object({
via: t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence"),
t.Literal("stale"),
t.Literal("manual"),
t.Null()
]),
deploy_id: t.String(),
still_occurring: t.Union([
t.Boolean(),
t.Null()
])
})
}),
t.Object({
id: t.String(),
organization_id: t.String(),
error_group_id: t.String(),
created_at: t.Date(),
type: t.Literal("triaged"),
investigation_id: t.Null(),
payload: t.Object({
classification: t.Union([
t.Literal("valid"),
t.Literal("noise")
]),
severity: t.Union([
t.Literal("critical"),
t.Literal("normal"),
t.Literal("low")
]),
headline: t.Union([
t.String(),
t.Null()
])
})
}),
t.Object({
id: t.String(),
organization_id: t.String(),
error_group_id: t.String(),
created_at: t.Date(),
type: t.Literal("resolved"),
investigation_id: t.Union([
t.String(),
t.Null()
]),
payload: t.Object({
via: t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence"),
t.Literal("stale"),
t.Literal("manual")
]),
deploy_id: t.Union([
t.String(),
t.Null()
]),
occurrence_count: t.Number()
})
}),
t.Object({
id: t.String(),
organization_id: t.String(),
error_group_id: t.String(),
created_at: t.Date(),
type: t.Literal("reopened"),
investigation_id: t.Union([
t.String(),
t.Null()
]),
payload: t.Object({
deploy_id: t.Union([
t.String(),
t.Null()
]),
occurrence_count: t.Number()
})
})
])

export type ErrorGroupEventType = Static<typeof ErrorGroupEventType>
export const ErrorGroupEventType = t.Index(ErrorGroupEventSchema, t.Literal('type'))

export type ErrorGroupRefSchema = Static<typeof ErrorGroupRefSchema>
export const ErrorGroupRefSchema = t.Object({
grouping_ref: t.String(),
error_group_id: t.String(),
project_id: t.String(),
expires_at: t.Date(),
created_at: t.Date()
})

export type ErrorGroupSeverity = Static<typeof ErrorGroupSeverity>
export const ErrorGroupSeverity = t.Union([
t.Literal("critical"),
t.Literal("normal"),
t.Literal("low")
])

export type ErrorGroupSchema = Static<typeof ErrorGroupSchema>
export const ErrorGroupSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
fingerprint: t.String(),
classification: t.Union([
t.Literal("valid"),
t.Literal("noise"),
t.Null()
]),
severity: t.Union([
t.Literal("critical"),
t.Literal("normal"),
t.Literal("low"),
t.Null()
]),
headline: t.Union([
t.String(),
t.Null()
]),
triaged_at: t.Union([
t.Date(),
t.Null()
]),
message: t.String(),
error_type: t.String(),
error_code: t.Union([
t.String(),
t.Null()
]),
culprit: t.Union([
t.String(),
t.Null()
]),
regressed_at: t.Union([
t.Date(),
t.Null()
]),
regressed_in_deploy_id: t.Union([
t.String(),
t.Null()
]),
regression_armed_at: t.Union([
t.Date(),
t.Null()
]),
resolution_state: t.Union([
t.Literal("resolved"),
t.Literal("open"),
t.Literal("ignored")
]),
resolved_by_investigation_id: t.Union([
t.String(),
t.Null()
]),
resolved_in_deploy_id: t.Union([
t.String(),
t.Null()
]),
resolved_via: t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence"),
t.Literal("stale"),
t.Literal("manual"),
t.Null()
]),
resolved_at: t.Union([
t.Date(),
t.Null()
]),
pending_resolution_type: t.Union([
t.Literal("commit"),
t.Literal("next_deploy"),
t.Null()
]),
pending_resolution_commit_sha: t.Union([
t.String(),
t.Null()
]),
pending_resolution_requested_at: t.Union([
t.Date(),
t.Null()
]),
first_seen_at: t.Date(),
last_seen_at: t.Date(),
first_deploy_id: t.String(),
occurrence_count: t.BigInt(),
daily_counts: t.Record(t.String(), t.Number()),
counts_by_release: t.Record(t.String(), t.Number()),
created_at: t.Date(),
updated_at: t.Date()
})

export type ErrorGroupSearchDocSchema = Static<typeof ErrorGroupSearchDocSchema>
export const ErrorGroupSearchDocSchema = t.Object({
error_group_id: t.String(),
project_id: t.String(),
description: t.String(),
description_hash: t.String(),
embedding: t.Array(t.Number()),
created_at: t.Date(),
updated_at: t.Date()
})

export type ExecutionMetrics1mSchema = Static<typeof ExecutionMetrics1mSchema>
export const ExecutionMetrics1mSchema = t.Object({
id: t.BigInt(),
project_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
release: t.String(),
execution_type_id: t.String(),
measurement_format: t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
]),
bucket_start: t.Date(),
started_executions: t.BigInt(),
completed_executions: t.BigInt(),
failed_executions: t.BigInt(),
duration_sample_count: t.BigInt(),
duration_sample_sum_us: t.Number(),
duration_sample_min_us: t.Union([
t.Number(),
t.Null()
]),
duration_sample_max_us: t.Union([
t.Number(),
t.Null()
]),
duration_histogram: t.Array(t.BigInt()),
invalid_timing_count: t.BigInt()
})

export type ExecutionMetricsDailySchema = Static<typeof ExecutionMetricsDailySchema>
export const ExecutionMetricsDailySchema = t.Object({
project_id: t.String(),
release: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_type_id: t.String(),
measurement_format: t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
]),
bucket_start: t.Date(),
started_executions: t.BigInt(),
completed_executions: t.BigInt(),
failed_executions: t.BigInt(),
duration_sample_count: t.BigInt(),
invalid_timing_count: t.BigInt(),
duration_sample_sum_us: t.Number(),
duration_sample_min_us: t.Union([
t.Number(),
t.Null()
]),
duration_sample_max_us: t.Union([
t.Number(),
t.Null()
]),
duration_histogram: t.Array(t.BigInt()),
first_observed_at: t.Date(),
last_observed_at: t.Date()
})

export type ExecutionMetricsRollupDaySchema = Static<typeof ExecutionMetricsRollupDaySchema>
export const ExecutionMetricsRollupDaySchema = t.Object({
bucket_start: t.Date(),
rolled_up_at: t.Date(),
raw_pruned: t.Boolean()
})

export type ExecutionRecordingActivationSchema = Static<typeof ExecutionRecordingActivationSchema>
export const ExecutionRecordingActivationSchema = t.Object({
organization_id: t.String(),
project_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_key: t.String(),
activated_at: t.Date(),
expires_at: t.Date(),
duration_ms: t.Number(),
created_at: t.Date()
})

export type ExecutionRecordingSchema = Static<typeof ExecutionRecordingSchema>
export const ExecutionRecordingSchema = t.Object({
id: t.String(),
session_id: t.String(),
project_id: t.String(),
organization_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_key: t.String(),
execution_id: t.String(),
kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
request_method: t.Union([
t.String(),
t.Null()
]),
request_status: t.Union([
t.Number(),
t.Null()
]),
duration_ms: t.Union([
t.Number(),
t.Null()
]),
outcome: t.Union([
t.Literal("error"),
t.Literal("success")
]),
occurrence_id: t.Union([
t.String(),
t.Null()
]),
release: t.String(),
capture_completeness: t.Union([
t.Literal("complete"),
t.Literal("partial"),
t.Literal("unavailable")
]),
capture_reason: t.Union([
t.String(),
t.Null()
]),
function_values: t.Union([
t.Literal("none"),
t.Literal("full"),
t.Literal("selective")
]),
state: t.Object({
version: t.Literal(4),
captureProfile: t.Object({
source: t.Union([
t.Literal("manual"),
t.Literal("automatic"),
t.Literal("scope-only")
]),
functionBoundaries: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
]),
functionValues: t.Union([
t.Literal("none"),
t.Literal("full"),
t.Literal("selective")
]),
timings: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
])
}),
executionId: t.String(),
execution: t.Object({
kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
name: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
eventType: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
request: t.Optional(t.Union([
t.Object({
method: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
route: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
status: t.Optional(t.Union([
t.Number(),
t.Null(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
functions: t.Array(t.Object({
functionId: t.String(),
name: t.String(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
params: t.Optional(t.Union([
t.Array(t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Object({
kind: t.Literal("object"),
properties: t.Array(t.Object({
key: t.String(),
binding: t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Object({
kind: t.Literal("array"),
elements: t.Array(t.Union([
t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("rest"),
binding: t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("omitted")
})
])
}),
t.Object({
kind: t.Literal("omitted")
})
]),
t.Object({
kind: t.Literal("omitted")
})
]))
}),
t.Object({
kind: t.Literal("rest"),
binding: t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("omitted")
})
])
}),
t.Object({
kind: t.Literal("omitted")
})
])
}))
}),
t.Object({
kind: t.Literal("array"),
elements: t.Array(t.Union([
t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("rest"),
binding: t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("omitted")
})
])
}),
t.Object({
kind: t.Literal("omitted")
})
]),
t.Object({
kind: t.Literal("omitted")
})
]))
}),
t.Object({
kind: t.Literal("rest"),
binding: t.Union([
t.Object({
kind: t.Literal("identifier"),
name: t.String()
}),
t.Any(),
t.Any(),
t.Any(),
t.Object({
kind: t.Literal("omitted")
})
])
}),
t.Object({
kind: t.Literal("omitted")
})
])),
t.Undefined()
])),
parentAttribution: t.Optional(t.Union([
t.Literal("pre_body_parameter_evaluation"),
t.Undefined()
])),
moduleIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
planIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})),
events: t.Array(t.Union([
t.Object({
type: t.Literal("function_enter"),
callId: t.Number(),
functionId: t.String(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
args: t.Optional(t.Union([
t.Array(t.Unknown()),
t.Undefined()
])),
argsOmitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
])),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
capturedAt: t.Optional(t.Union([
t.Literal("enter"),
t.Literal("throw"),
t.Undefined()
])),
provenance: t.Optional(t.Union([
t.Literal("observed"),
t.Literal("inferred"),
t.Literal("inferred-ambiguous"),
t.Literal("unlinked"),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_exit"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
returnValue: t.Optional(t.Unknown())
}),
t.Object({
type: t.Literal("function_throw"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
error: t.Optional(t.Unknown()),
throwLocation: t.Optional(t.Union([
t.Object({
file: t.String(),
inApp: t.Boolean(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
function: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_calls_suppressed"),
functionId: t.String(),
suppressedCallCount: t.Number(),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
lastTimestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationCount: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
totalDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("awaited"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
value: t.Optional(t.Unknown()),
omitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("expression_observed"),
siteId: t.Union([
t.String(),
t.Number()
]),
value: t.Unknown(),
callId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})
])),
startedAt: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
recorder: t.Optional(t.Union([
t.Object({
inlineWallTimeMs: t.Number()
}),
t.Undefined()
])),
input: t.Optional(t.Unknown()),
durationSampling: t.Optional(t.Union([
t.Object({
policy: t.Literal("progressive")
}),
t.Undefined()
])),
truncated: t.Optional(t.Union([
t.Object({
eventsDropped: t.Number()
}),
t.Undefined()
])),
capture: t.Optional(t.Union([
t.Object({
completeness: t.Union([
t.Literal("partial"),
t.Literal("unavailable")
]),
reason: t.Union([
t.Literal("process_memory_budget"),
t.Literal("long_lived_execution_budget"),
t.Literal("retained_state_evicted"),
t.Literal("attribution_invariant"),
t.Literal("plan_disabled_after_attribution_invariant"),
t.Literal("values_off"),
t.Literal("helpers_sparse"),
t.Literal("value_observations_omitted"),
t.Literal("open_execution_budget"),
t.Literal("structural_events_truncated")
]),
valuesDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
eventsDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
buildId: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
historyLinks: t.Optional(t.Union([
t.Array(t.Object({
executionId: t.String(),
relationship: t.Union([
t.Literal("inferred"),
t.Literal("observed-write"),
t.Literal("last-observed-write")
]),
key: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
t.Undefined()
])),
notes: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
}),
state_bytes: t.Number(),
created_at: t.Date()
})

export type ExecutionRecordingSessionSchema = Static<typeof ExecutionRecordingSessionSchema>
export const ExecutionRecordingSessionSchema = t.Object({
id: t.String(),
project_id: t.String(),
organization_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_key: t.String(),
requested_count: t.Number(),
expires_at: t.Date(),
status: t.Union([
t.Literal("cancelled"),
t.Literal("complete"),
t.Literal("active"),
t.Literal("expired")
]),
settings_overrides: t.Union([
t.Object({
recorder_enabled: t.Optional(t.Union([
t.Boolean(),
t.Undefined()
])),
fullCaptureDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxEventsPerExecution: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxCapturedCallsPerFunction: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxActiveMemoryBytes: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxExecutionHoldMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxRetainedErrorRecordings: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxDepth: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxObjectKeys: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxArrayElements: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxStringLength: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxSerializedValueBytes: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
excludeSources: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
])),
redactKeys: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
}),
t.Null()
]),
created_by: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
cancelled_at: t.Union([
t.Date(),
t.Null()
])
})

export type ExecutionTypeSchema = Static<typeof ExecutionTypeSchema>
export const ExecutionTypeSchema = t.Object({
id: t.String(),
project_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_key: t.String(),
organization_id: t.String(),
kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
http_method: t.Union([
t.String(),
t.Null()
]),
route: t.Union([
t.String(),
t.Null()
]),
name: t.Union([
t.String(),
t.Null()
]),
first_seen_at: t.Union([
t.Date(),
t.Null()
]),
last_seen_at: t.Union([
t.Date(),
t.Null()
])
})

export type FunctionMetrics1mSchema = Static<typeof FunctionMetrics1mSchema>
export const FunctionMetrics1mSchema = t.Object({
id: t.BigInt(),
project_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
function_id: t.BigInt(),
execution_type_id: t.String(),
measurement_format: t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
]),
bucket_start: t.Date(),
started_calls: t.BigInt(),
completed_calls: t.BigInt(),
failed_calls: t.BigInt(),
duration_sample_count: t.BigInt(),
duration_sample_sum_us: t.Number(),
duration_sample_min_us: t.Union([
t.Number(),
t.Null()
]),
duration_sample_max_us: t.Union([
t.Number(),
t.Null()
]),
duration_histogram: t.Array(t.BigInt()),
invalid_timing_count: t.BigInt()
})

export type MeasurementFormat = Static<typeof MeasurementFormat>
export const MeasurementFormat = t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
])

export type FunctionMetricsDailySchema = Static<typeof FunctionMetricsDailySchema>
export const FunctionMetricsDailySchema = t.Object({
project_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
execution_type_id: t.String(),
measurement_format: t.Union([
t.Literal("timing_full_v1"),
t.Literal("timing_sampled_v1")
]),
bucket_start: t.Date(),
duration_sample_count: t.BigInt(),
invalid_timing_count: t.BigInt(),
duration_sample_sum_us: t.Number(),
duration_sample_min_us: t.Union([
t.Number(),
t.Null()
]),
duration_sample_max_us: t.Union([
t.Number(),
t.Null()
]),
duration_histogram: t.Array(t.BigInt()),
started_calls: t.BigInt(),
completed_calls: t.BigInt(),
failed_calls: t.BigInt(),
function_id: t.BigInt(),
first_observed_at: t.Date(),
last_observed_at: t.Date()
})

export type FunctionIdentityScope = Static<typeof FunctionIdentityScope>
export const FunctionIdentityScope = t.Object({
kind: t.Union([
t.Literal("object"),
t.Literal("function"),
t.Literal("namespace"),
t.Literal("class"),
t.Literal("property")
]),
name: t.String()
})

export type StableFunctionIdentityDescriptor = Static<typeof StableFunctionIdentityDescriptor>
export const StableFunctionIdentityDescriptor = t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("stable"),
source_basis: t.Union([
t.Literal("repository"),
t.Literal("package")
]),
package_name: t.Union([
t.String(),
t.Null()
]),
path: t.String(),
scopes: t.Array(t.Object({
kind: t.Union([
t.Literal("object"),
t.Literal("function"),
t.Literal("namespace"),
t.Literal("class"),
t.Literal("property")
]),
name: t.String()
})),
declaration_kind: t.Union([
t.Literal("function"),
t.Literal("method"),
t.Literal("arrow"),
t.Literal("getter"),
t.Literal("setter"),
t.Literal("constructor")
]),
binding_name: t.String(),
is_static: t.Boolean()
})

export type ReleaseScopedFunctionIdentityDescriptor = Static<typeof ReleaseScopedFunctionIdentityDescriptor>
export const ReleaseScopedFunctionIdentityDescriptor = t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("release_scoped"),
declaration_id: t.String()
})

export type FunctionIdentityDescriptor = Static<typeof FunctionIdentityDescriptor>
export const FunctionIdentityDescriptor = t.Union([
t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("stable"),
source_basis: t.Union([
t.Literal("repository"),
t.Literal("package")
]),
package_name: t.Union([
t.String(),
t.Null()
]),
path: t.String(),
scopes: t.Array(t.Object({
kind: t.Union([
t.Literal("object"),
t.Literal("function"),
t.Literal("namespace"),
t.Literal("class"),
t.Literal("property")
]),
name: t.String()
})),
declaration_kind: t.Union([
t.Literal("function"),
t.Literal("method"),
t.Literal("arrow"),
t.Literal("getter"),
t.Literal("setter"),
t.Literal("constructor")
]),
binding_name: t.String(),
is_static: t.Boolean()
}),
t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("release_scoped"),
declaration_id: t.String()
})
])

export type FunctionMetricsDeclaration = Static<typeof FunctionMetricsDeclaration>
export const FunctionMetricsDeclaration = t.Object({
runtime_id: t.String(),
logical_key: t.String(),
identity_kind: t.Union([
t.Literal("stable"),
t.Literal("release_scoped")
]),
descriptor: t.Union([
t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("stable"),
source_basis: t.Union([
t.Literal("repository"),
t.Literal("package")
]),
package_name: t.Union([
t.String(),
t.Null()
]),
path: t.String(),
scopes: t.Array(t.Object({
kind: t.Union([
t.Literal("object"),
t.Literal("function"),
t.Literal("namespace"),
t.Literal("class"),
t.Literal("property")
]),
name: t.String()
})),
declaration_kind: t.Union([
t.Literal("function"),
t.Literal("method"),
t.Literal("arrow"),
t.Literal("getter"),
t.Literal("setter"),
t.Literal("constructor")
]),
binding_name: t.String(),
is_static: t.Boolean()
}),
t.Object({
identity_version: t.Literal(1),
identity_kind: t.Literal("release_scoped"),
declaration_id: t.String()
})
]),
source_range: t.Union([
t.Object({
start_line: t.Number(),
start_column: t.Number(),
end_line: t.Number(),
end_column: t.Number()
}),
t.Null()
]),
implementation_fingerprint: t.Union([
t.String(),
t.Null()
])
})

export type FunctionMetricsRollupDaySchema = Static<typeof FunctionMetricsRollupDaySchema>
export const FunctionMetricsRollupDaySchema = t.Object({
bucket_start: t.Date(),
rolled_up_at: t.Date(),
raw_pruned: t.Boolean()
})

export type FunctionSchema = Static<typeof FunctionSchema>
export const FunctionSchema = t.Object({
id: t.BigInt(),
project_id: t.String(),
identity_version: t.Literal(1),
release: t.String(),
source_range: t.Union([
t.Object({
start_line: t.Number(),
start_column: t.Number(),
end_line: t.Number(),
end_column: t.Number()
}),
t.Null()
]),
implementation_fingerprint: t.Union([
t.String(),
t.Null()
]),
logical_key: t.String(),
identity_kind: t.Union([
t.Literal("stable"),
t.Literal("release_scoped")
]),
descriptor: t.Record(t.String(), t.Unknown()),
display_name: t.Union([
t.String(),
t.Null()
]),
display_path: t.Union([
t.String(),
t.Null()
]),
path: t.Union([
t.String(),
t.Null()
]),
binding_name: t.Union([
t.String(),
t.Null()
]),
declaration_kind: t.Union([
t.Literal("function"),
t.Literal("method"),
t.Literal("arrow"),
t.Literal("getter"),
t.Literal("setter"),
t.Literal("constructor"),
t.Null()
]),
is_static: t.Union([
t.Boolean(),
t.Null()
]),
created_at: t.Date()
})

export type GithubInstallationSchema = Static<typeof GithubInstallationSchema>
export const GithubInstallationSchema = t.Object({
id: t.String(),
organization_id: t.String(),
installation_id: t.BigInt(),
created_at: t.Date(),
updated_at: t.Date()
})

export type IngestIdempotencyKeySchema = Static<typeof IngestIdempotencyKeySchema>
export const IngestIdempotencyKeySchema = t.Object({
key: t.String(),
created_at: t.Date()
})

export type InstrumentationManifestVerification = Static<typeof InstrumentationManifestVerification>
export const InstrumentationManifestVerification = t.Object({
status: t.Union([
t.Literal("partial"),
t.Literal("unavailable"),
t.Literal("verified"),
t.Literal("ambiguous"),
t.Literal("commit_not_found")
]),
verified: t.Number(),
unresolved: t.Array(t.Object({
packageRelativePath: t.String(),
reason: t.Union([
t.Literal("ambiguous"),
t.Literal("commit_not_found"),
t.Literal("not_found"),
t.Literal("invalid_mapping"),
t.Literal("github_unavailable")
]),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
candidates: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
})),
packages: t.Optional(t.Union([
t.Array(t.Object({
repositoryRoot: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
t.Undefined()
]))
})

export type InstrumentationManifest = Static<typeof InstrumentationManifest>
export const InstrumentationManifest = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
release: t.String(),
sources: t.Array(t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
source_roots: t.Union([
t.Object({
packages: t.Record(t.String(), t.String()),
default: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
}),
t.Null()
]),
path_index: t.Object({
paths: t.Record(t.String(), t.Record(t.String(), t.String())),
sourceRoots: t.Optional(t.Union([
t.Object({
packages: t.Record(t.String(), t.String()),
default: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
schema_version: t.Literal(4),
verification: t.Union([
t.Object({
status: t.Union([
t.Literal("partial"),
t.Literal("unavailable"),
t.Literal("verified"),
t.Literal("ambiguous"),
t.Literal("commit_not_found")
]),
verified: t.Number(),
unresolved: t.Array(t.Object({
packageRelativePath: t.String(),
reason: t.Union([
t.Literal("ambiguous"),
t.Literal("commit_not_found"),
t.Literal("not_found"),
t.Literal("invalid_mapping"),
t.Literal("github_unavailable")
]),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
candidates: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
})),
packages: t.Optional(t.Union([
t.Array(t.Object({
repositoryRoot: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
t.Undefined()
]))
}),
t.Null()
]),
updated_at: t.Date(),
created_at: t.Date()
})

export type InvitationSchema = Static<typeof InvitationSchema>
export const InvitationSchema = t.Object({
id: t.String(),
organizationId: t.String(),
email: t.String(),
role: t.Union([
t.String(),
t.Null()
]),
status: t.Union([
t.Literal("pending"),
t.Literal("accepted"),
t.Literal("rejected"),
t.Literal("canceled")
]),
expiresAt: t.Date(),
createdAt: t.Date(),
inviterId: t.String()
})

export type JwksSchema = Static<typeof JwksSchema>
export const JwksSchema = t.Object({
id: t.String(),
publicKey: t.String(),
privateKey: t.String(),
createdAt: t.Date(),
expiresAt: t.Union([
t.Date(),
t.Null()
]),
alg: t.Union([
t.String(),
t.Null()
]),
crv: t.Union([
t.String(),
t.Null()
])
})

export type McpFeedbackKind = Static<typeof McpFeedbackKind>
export const McpFeedbackKind = t.Union([
t.Literal("other"),
t.Literal("wrong_tool"),
t.Literal("new_tool")
])

export type McpFeedbackSchema = Static<typeof McpFeedbackSchema>
export const McpFeedbackSchema = t.Object({
id: t.String(),
user_id: t.String(),
client_id: t.String(),
kind: t.Union([
t.Literal("other"),
t.Literal("wrong_tool"),
t.Literal("new_tool")
]),
trying_to_do: t.String(),
tool: t.Union([
t.String(),
t.Null()
]),
suggested_shape: t.Union([
t.String(),
t.Null()
]),
details: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date()
})

export type MemberSchema = Static<typeof MemberSchema>
export const MemberSchema = t.Object({
id: t.String(),
organizationId: t.String(),
userId: t.String(),
role: t.String(),
createdAt: t.Date()
})

export type MetricBatchSchema = Static<typeof MetricBatchSchema>
export const MetricBatchSchema = t.Object({
project_id: t.String(),
producer_id: t.String(),
batch_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
digest: t.String(),
coverage: t.Object({
covered_bucket_starts: t.Array(t.String()),
skipped_unresolved_execution_type: t.Number(),
dropped_active_series: t.Number(),
dropped_byte_budget: t.Number(),
dropped_queue_budget: t.Number(),
dropped_late_completion: t.Number(),
dropped_unexportable: t.Number()
}),
received_at: t.Date()
})

export type ModelPricingSchema = Static<typeof ModelPricingSchema>
export const ModelPricingSchema = t.Object({
id: t.String(),
gateway: t.String(),
provider: t.String(),
region: t.String(),
canonical_model: t.String(),
provider_model_id: t.String(),
input_per_mtok: t.Number(),
output_per_mtok: t.Number(),
cache_read_per_mtok: t.Number(),
cache_write_per_mtok: t.Number(),
effective_from: t.Date(),
effective_to: t.Union([
t.Date(),
t.Null()
]),
created_at: t.Date()
})

export type OauthAccessTokenSchema = Static<typeof OauthAccessTokenSchema>
export const OauthAccessTokenSchema = t.Object({
id: t.String(),
token: t.String(),
clientId: t.String(),
sessionId: t.Union([
t.String(),
t.Null()
]),
userId: t.Union([
t.String(),
t.Null()
]),
referenceId: t.Union([
t.String(),
t.Null()
]),
authorizationCodeId: t.Union([
t.String(),
t.Null()
]),
resources: t.Union([
t.Array(t.String()),
t.Null()
]),
requestedUserInfoClaims: t.Union([
t.Array(t.String()),
t.Null()
]),
refreshId: t.Union([
t.String(),
t.Null()
]),
expiresAt: t.Date(),
createdAt: t.Date(),
revoked: t.Union([
t.Date(),
t.Null()
]),
confirmation: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
]),
scopes: t.Array(t.String())
})

export type OauthClientAssertionSchema = Static<typeof OauthClientAssertionSchema>
export const OauthClientAssertionSchema = t.Object({
id: t.String(),
expiresAt: t.Date()
})

export type OauthClientResourceSchema = Static<typeof OauthClientResourceSchema>
export const OauthClientResourceSchema = t.Object({
id: t.String(),
clientId: t.String(),
resourceId: t.String(),
metadata: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
]),
createdAt: t.Union([
t.Date(),
t.Null()
])
})

export type OauthClientSchema = Static<typeof OauthClientSchema>
export const OauthClientSchema = t.Object({
id: t.String(),
clientId: t.String(),
clientSecret: t.Union([
t.String(),
t.Null()
]),
clientDiscoveryId: t.Union([
t.String(),
t.Null()
]),
disabled: t.Union([
t.Boolean(),
t.Null()
]),
skipConsent: t.Union([
t.Boolean(),
t.Null()
]),
enableEndSession: t.Union([
t.Boolean(),
t.Null()
]),
subjectType: t.Union([
t.String(),
t.Null()
]),
scopes: t.Union([
t.Array(t.String()),
t.Null()
]),
clientCredentialsScopes: t.Union([
t.Array(t.String()),
t.Null()
]),
userId: t.Union([
t.String(),
t.Null()
]),
createdAt: t.Union([
t.Date(),
t.Null()
]),
updatedAt: t.Union([
t.Date(),
t.Null()
]),
name: t.Union([
t.String(),
t.Null()
]),
uri: t.Union([
t.String(),
t.Null()
]),
icon: t.Union([
t.String(),
t.Null()
]),
contacts: t.Union([
t.Array(t.String()),
t.Null()
]),
tos: t.Union([
t.String(),
t.Null()
]),
policy: t.Union([
t.String(),
t.Null()
]),
softwareId: t.Union([
t.String(),
t.Null()
]),
softwareVersion: t.Union([
t.String(),
t.Null()
]),
softwareStatement: t.Union([
t.String(),
t.Null()
]),
redirectUris: t.Array(t.String()),
postLogoutRedirectUris: t.Union([
t.Array(t.String()),
t.Null()
]),
backchannelLogoutUri: t.Union([
t.String(),
t.Null()
]),
backchannelLogoutSessionRequired: t.Union([
t.Boolean(),
t.Null()
]),
tokenEndpointAuthMethod: t.Union([
t.String(),
t.Null()
]),
applicationType: t.Union([
t.String(),
t.Null()
]),
jwks: t.Union([
t.String(),
t.Null()
]),
jwksUri: t.Union([
t.String(),
t.Null()
]),
grantTypes: t.Union([
t.Array(t.String()),
t.Null()
]),
responseTypes: t.Union([
t.Array(t.String()),
t.Null()
]),
requirePKCE: t.Union([
t.Boolean(),
t.Null()
]),
dpopBoundAccessTokens: t.Union([
t.Boolean(),
t.Null()
]),
referenceId: t.Union([
t.String(),
t.Null()
]),
metadata: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
])
})

export type OauthConsentSchema = Static<typeof OauthConsentSchema>
export const OauthConsentSchema = t.Object({
id: t.String(),
clientId: t.String(),
userId: t.Union([
t.String(),
t.Null()
]),
referenceId: t.Union([
t.String(),
t.Null()
]),
resources: t.Union([
t.Array(t.String()),
t.Null()
]),
requestedUserInfoClaims: t.Union([
t.Array(t.String()),
t.Null()
]),
scopes: t.Array(t.String()),
createdAt: t.Date(),
updatedAt: t.Date()
})

export type OauthRefreshTokenSchema = Static<typeof OauthRefreshTokenSchema>
export const OauthRefreshTokenSchema = t.Object({
id: t.String(),
token: t.String(),
clientId: t.String(),
sessionId: t.Union([
t.String(),
t.Null()
]),
userId: t.String(),
referenceId: t.Union([
t.String(),
t.Null()
]),
authorizationCodeId: t.Union([
t.String(),
t.Null()
]),
resources: t.Union([
t.Array(t.String()),
t.Null()
]),
requestedUserInfoClaims: t.Union([
t.Array(t.String()),
t.Null()
]),
expiresAt: t.Date(),
createdAt: t.Date(),
revoked: t.Union([
t.Date(),
t.Null()
]),
rotatedAt: t.Union([
t.Date(),
t.Null()
]),
rotationReplayResponse: t.Union([
t.String(),
t.Null()
]),
rotationReplayExpiresAt: t.Union([
t.Date(),
t.Null()
]),
authTime: t.Union([
t.Date(),
t.Null()
]),
confirmation: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
]),
scopes: t.Array(t.String())
})

export type OauthResourceSchema = Static<typeof OauthResourceSchema>
export const OauthResourceSchema = t.Object({
id: t.String(),
identifier: t.String(),
name: t.String(),
accessTokenTtl: t.Union([
t.Number(),
t.Null()
]),
refreshTokenTtl: t.Union([
t.Number(),
t.Null()
]),
signingAlgorithm: t.Union([
t.String(),
t.Null()
]),
signingKeyId: t.Union([
t.String(),
t.Null()
]),
allowedScopes: t.Union([
t.Array(t.String()),
t.Null()
]),
customClaims: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
]),
dpopBoundAccessTokensRequired: t.Union([
t.Boolean(),
t.Null()
]),
disabled: t.Union([
t.Boolean(),
t.Null()
]),
createdAt: t.Union([
t.Date(),
t.Null()
]),
updatedAt: t.Union([
t.Date(),
t.Null()
]),
policyVersion: t.Union([
t.Number(),
t.Null()
]),
metadata: t.Union([
t.Record(t.String(), t.Unknown()),
t.Null()
])
})

export type OccurrenceRuntimeStateSchema = Static<typeof OccurrenceRuntimeStateSchema>
export const OccurrenceRuntimeStateSchema = t.Object({
occurrence_id: t.String(),
organization_id: t.String(),
project_id: t.String(),
schema_version: t.Number(),
execution_id: t.String(),
execution_kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
execution_duration_ms: t.Number(),
recorder_inline_wall_time_ms: t.Union([
t.Number(),
t.Null()
]),
event_count: t.Number(),
state_bytes: t.Number(),
events_truncated: t.Boolean(),
truncated_events_dropped: t.Number(),
capture_completeness: t.Union([
t.Literal("complete"),
t.Literal("partial")
]),
capture_reason: t.Union([
t.String(),
t.Null()
]),
values_dropped_by_memory_budget: t.Number(),
events_dropped_by_memory_budget: t.Number(),
state: t.Object({
version: t.Literal(4),
captureProfile: t.Object({
source: t.Union([
t.Literal("manual"),
t.Literal("automatic"),
t.Literal("scope-only")
]),
functionBoundaries: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
]),
functionValues: t.Union([
t.Literal("none"),
t.Literal("full"),
t.Literal("selective")
]),
timings: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("full")
])
}),
executionId: t.String(),
execution: t.Object({
kind: t.Union([
t.Literal("custom"),
t.Literal("http"),
t.Literal("serverless"),
t.Literal("job"),
t.Literal("scheduled"),
t.Literal("interaction"),
t.Literal("detached")
]),
name: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
eventType: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
request: t.Optional(t.Union([
t.Object({
method: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
route: t.Optional(t.Union([
t.String(),
t.Null(),
t.Undefined()
])),
status: t.Optional(t.Union([
t.Number(),
t.Null(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
functions: t.Array(t.Object({
functionId: t.String(),
name: t.String(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
params: t.Optional(t.Union([
t.Array(InstrumentationParamBinding),
t.Undefined()
])),
parentAttribution: t.Optional(t.Union([
t.Literal("pre_body_parameter_evaluation"),
t.Undefined()
])),
moduleIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
planIndex: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})),
events: t.Array(t.Union([
t.Object({
type: t.Literal("function_enter"),
callId: t.Number(),
functionId: t.String(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
args: t.Optional(t.Union([
t.Array(t.Unknown()),
t.Undefined()
])),
argsOmitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
])),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
capturedAt: t.Optional(t.Union([
t.Literal("enter"),
t.Literal("throw"),
t.Undefined()
])),
provenance: t.Optional(t.Union([
t.Literal("observed"),
t.Literal("inferred"),
t.Literal("inferred-ambiguous"),
t.Literal("unlinked"),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_exit"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
returnValue: t.Optional(t.Unknown())
}),
t.Object({
type: t.Literal("function_throw"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
error: t.Optional(t.Unknown()),
throwLocation: t.Optional(t.Union([
t.Object({
file: t.String(),
inApp: t.Boolean(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
function: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("function_calls_suppressed"),
functionId: t.String(),
suppressedCallCount: t.Number(),
parentCallId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
lastTimestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationCount: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
sampledDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
totalDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("awaited"),
callId: t.Number(),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
value: t.Optional(t.Unknown()),
omitted: t.Optional(t.Union([
t.Literal(true),
t.Undefined()
]))
}),
t.Object({
type: t.Literal("expression_observed"),
siteId: t.Union([
t.String(),
t.Number()
]),
value: t.Unknown(),
callId: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
timestampMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})
])),
startedAt: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
durationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
recorder: t.Optional(t.Union([
t.Object({
inlineWallTimeMs: t.Number()
}),
t.Undefined()
])),
input: t.Optional(t.Unknown()),
durationSampling: t.Optional(t.Union([
t.Object({
policy: t.Literal("progressive")
}),
t.Undefined()
])),
truncated: t.Optional(t.Union([
t.Object({
eventsDropped: t.Number()
}),
t.Undefined()
])),
capture: t.Optional(t.Union([
t.Object({
completeness: t.Union([
t.Literal("partial"),
t.Literal("unavailable")
]),
reason: t.Union([
t.Literal("process_memory_budget"),
t.Literal("long_lived_execution_budget"),
t.Literal("retained_state_evicted"),
t.Literal("attribution_invariant"),
t.Literal("plan_disabled_after_attribution_invariant"),
t.Literal("values_off"),
t.Literal("helpers_sparse"),
t.Literal("value_observations_omitted"),
t.Literal("open_execution_budget"),
t.Literal("structural_events_truncated")
]),
valuesDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
eventsDropped: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
buildId: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
historyLinks: t.Optional(t.Union([
t.Array(t.Object({
executionId: t.String(),
relationship: t.Union([
t.Literal("inferred"),
t.Literal("observed-write"),
t.Literal("last-observed-write")
]),
key: t.Optional(t.Union([
t.String(),
t.Undefined()
]))
})),
t.Undefined()
])),
notes: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
}),
created_at: t.Date()
})

export type OccurrenceSampleReason = Static<typeof OccurrenceSampleReason>
export const OccurrenceSampleReason = t.Union([
t.Literal("first_n"),
t.Literal("dimension_change"),
t.Literal("regression")
])

export type OccurrenceSchema = Static<typeof OccurrenceSchema>
export const OccurrenceSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
error_group_id: t.String(),
deploy_id: t.String(),
release: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
origin: t.Union([
t.Literal("server"),
t.Literal("client")
]),
sample_reason: t.Union([
t.Literal("first_n"),
t.Literal("dimension_change"),
t.Literal("regression")
]),
message: t.String(),
stack_frames: t.Array(t.Object({
filename: t.String(),
in_app: t.Boolean(),
source: t.Optional(t.Union([
t.Object({
packageRelativePath: t.String(),
packageName: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
repositoryPath: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
column: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}),
t.Undefined()
])),
function: t.Optional(t.Union([
t.String(),
t.Undefined()
])),
lineno: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
colno: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
})),
request_method: t.Union([
t.String(),
t.Null()
]),
request_route: t.Union([
t.String(),
t.Null()
]),
request_status: t.Union([
t.Number(),
t.Null()
]),
resolution: t.Union([
t.Literal("none"),
t.Literal("partial"),
t.Literal("exact"),
t.Null()
]),
occurred_at: t.Date(),
created_at: t.Date()
})

export type OrganizationBillingSettingsSchema = Static<typeof OrganizationBillingSettingsSchema>
export const OrganizationBillingSettingsSchema = t.Object({
organization_id: t.String(),
metrics_storage_spend_limit_usd: t.Union([
t.Number(),
t.Null()
])
})

export type OrganizationCreditAccountSchema = Static<typeof OrganizationCreditAccountSchema>
export const OrganizationCreditAccountSchema = t.Object({
organization_id: t.String(),
included_available_usd: t.Number(),
purchased_available_usd: t.Number(),
included_period_start: t.Union([
t.Date(),
t.Null()
])
})

export type OrganizationCreditLedgerKind = Static<typeof OrganizationCreditLedgerKind>
export const OrganizationCreditLedgerKind = t.Union([
t.Literal("included_grant"),
t.Literal("included_expire"),
t.Literal("purchase"),
t.Literal("debit"),
t.Literal("hold"),
t.Literal("hold_release"),
t.Literal("refund")
])

export type OrganizationCreditLedgerBucket = Static<typeof OrganizationCreditLedgerBucket>
export const OrganizationCreditLedgerBucket = t.Union([
t.Literal("included"),
t.Literal("purchased")
])

export type OrganizationCreditLedgerSource = Static<typeof OrganizationCreditLedgerSource>
export const OrganizationCreditLedgerSource = t.Union([
t.Literal("sandbox"),
t.Literal("hold"),
t.Literal("period"),
t.Literal("topup"),
t.Literal("llm")
])

export type OrganizationCreditLedgerSchema = Static<typeof OrganizationCreditLedgerSchema>
export const OrganizationCreditLedgerSchema = t.Object({
id: t.String(),
organization_id: t.String(),
kind: t.Union([
t.Literal("included_grant"),
t.Literal("included_expire"),
t.Literal("purchase"),
t.Literal("debit"),
t.Literal("hold"),
t.Literal("hold_release"),
t.Literal("refund")
]),
bucket: t.Union([
t.Literal("included"),
t.Literal("purchased")
]),
source: t.Union([
t.Literal("sandbox"),
t.Literal("hold"),
t.Literal("period"),
t.Literal("topup"),
t.Literal("llm")
]),
amount_usd: t.Number(),
idempotency_key: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
conversation_message_id: t.Union([
t.String(),
t.Null()
]),
stripe_checkout_session_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date()
})

export type OrganizationLlmUsageKind = Static<typeof OrganizationLlmUsageKind>
export const OrganizationLlmUsageKind = t.Union([
t.Literal("triage"),
t.Literal("investigation"),
t.Literal("conversation"),
t.Literal("ingest_redaction"),
t.Literal("ingest_embedding"),
t.Literal("ingest_grouping")
])

export type OrganizationLlmUsageSchema = Static<typeof OrganizationLlmUsageSchema>
export const OrganizationLlmUsageSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.Union([
t.String(),
t.Null()
]),
investigation_id: t.Union([
t.String(),
t.Null()
]),
conversation_message_id: t.Union([
t.String(),
t.Null()
]),
usage_kind: t.Union([
t.Literal("triage"),
t.Literal("investigation"),
t.Literal("conversation"),
t.Literal("ingest_redaction"),
t.Literal("ingest_embedding"),
t.Literal("ingest_grouping")
]),
gateway: t.String(),
provider: t.String(),
region: t.String(),
canonical_model: t.String(),
provider_model_id: t.String(),
agent_version: t.Union([
t.String(),
t.Null()
]),
input_tokens: t.Number(),
output_tokens: t.Number(),
cache_read_tokens: t.Number(),
cache_write_tokens: t.Number(),
request_count: t.Number(),
created_at: t.Date()
})

export type OrganizationMetricsStorageInvoiceSchema = Static<typeof OrganizationMetricsStorageInvoiceSchema>
export const OrganizationMetricsStorageInvoiceSchema = t.Object({
organization_id: t.String(),
period_start: t.Date(),
period_end: t.Date(),
amount_cents: t.Number(),
stripe_invoice_item_id: t.Union([
t.String(),
t.Null()
]),
stripe_invoice_id: t.Union([
t.String(),
t.Null()
]),
settled_at: t.Union([
t.Date(),
t.Null()
]),
created_at: t.Date()
})

export type OrganizationMetricsStorageSampleSchema = Static<typeof OrganizationMetricsStorageSampleSchema>
export const OrganizationMetricsStorageSampleSchema = t.Object({
organization_id: t.String(),
sampled_at: t.Date(),
used_bytes: t.BigInt(),
included_bytes: t.BigInt(),
plan: t.String(),
period_start: t.Union([
t.Date(),
t.Null()
]),
period_end: t.Union([
t.Date(),
t.Null()
]),
spend_limit_usd: t.Union([
t.Number(),
t.Null()
])
})

export type OrganizationMetricsStorageSchema = Static<typeof OrganizationMetricsStorageSchema>
export const OrganizationMetricsStorageSchema = t.Object({
organization_id: t.String(),
used_bytes: t.BigInt(),
paused_at: t.Union([
t.Date(),
t.Null()
])
})

export type OrganizationPlanTransitionSchema = Static<typeof OrganizationPlanTransitionSchema>
export const OrganizationPlanTransitionSchema = t.Object({
organization_id: t.String(),
subscription_id: t.String(),
from_plan: t.String(),
to_plan: t.String(),
period_start: t.Date(),
period_end: t.Date(),
detected_at: t.Date(),
effective_at: t.Union([
t.Date(),
t.Null()
])
})

export type OrganizationRecordingPeriodUsageSchema = Static<typeof OrganizationRecordingPeriodUsageSchema>
export const OrganizationRecordingPeriodUsageSchema = t.Object({
organization_id: t.String(),
period_start: t.Date(),
captured_count: t.Number()
})

export type OrganizationSandboxCleanupSchema = Static<typeof OrganizationSandboxCleanupSchema>
export const OrganizationSandboxCleanupSchema = t.Object({
boxd_machine_id: t.String(),
organization_id: t.String(),
created_at: t.Date()
})

export type OrganizationSandboxUsageSchema = Static<typeof OrganizationSandboxUsageSchema>
export const OrganizationSandboxUsageSchema = t.Object({
id: t.String(),
organization_id: t.String(),
investigation_id: t.Union([
t.String(),
t.Null()
]),
boxd_machine_id: t.String(),
window_start: t.Date(),
window_end: t.Date(),
cost_micro: t.BigInt(),
currency: t.String(),
cost_usd: t.Number()
})

export type OrganizationToolkitConnectionSchema = Static<typeof OrganizationToolkitConnectionSchema>
export const OrganizationToolkitConnectionSchema = t.Object({
id: t.String(),
organization_id: t.String(),
toolkit_slug: t.String(),
composio_connected_account_id: t.String(),
display_name: t.String(),
connected_by_user_id: t.Union([
t.String(),
t.Null()
]),
created_at: t.Date(),
updated_at: t.Date()
})

export type OrganizationUsageTopupSchema = Static<typeof OrganizationUsageTopupSchema>
export const OrganizationUsageTopupSchema = t.Object({
id: t.String(),
organization_id: t.String(),
stripe_checkout_session_id: t.String(),
paid_usd: t.Number(),
credit_usd: t.Number(),
created_at: t.Date()
})

export type ProjectApiKeySchema = Static<typeof ProjectApiKeySchema>
export const ProjectApiKeySchema = t.Object({
id: t.String(),
project_id: t.String(),
api_key_hash: t.String(),
name: t.String(),
created_at: t.Date(),
updated_at: t.Date()
})

export type ProjectDsnSchema = Static<typeof ProjectDsnSchema>
export const ProjectDsnSchema = t.Object({
id: t.String(),
project_id: t.String(),
public_key: t.String(),
created_at: t.Date(),
updated_at: t.Date()
})

export type ProjectIntegrationKind = Static<typeof ProjectIntegrationKind>
export const ProjectIntegrationKind = t.Union([
t.Literal("discord"),
t.Literal("slack"),
t.Literal("github")
])

export type GithubIntegrationConfig = Static<typeof GithubIntegrationConfig>
export const GithubIntegrationConfig = t.Object({
repo_full_name: t.Union([
t.String(),
t.Null()
])
})

export type DiscordIntegrationConfig = Static<typeof DiscordIntegrationConfig>
export const DiscordIntegrationConfig = t.Object({
channel_id: t.String()
})

export type SlackIntegrationConfig = Static<typeof SlackIntegrationConfig>
export const SlackIntegrationConfig = t.Object({
channel_id: t.String()
})

export type GithubProjectIntegrationSchema = Static<typeof GithubProjectIntegrationSchema>
export const GithubProjectIntegrationSchema = t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("github"),
github_installation_id: t.Union([
t.String(),
t.Null()
]),
guild_id: t.Null(),
slack_installation_id: t.Null(),
config: t.Object({
repo_full_name: t.Union([
t.String(),
t.Null()
])
})
})

export type DiscordProjectIntegrationSchema = Static<typeof DiscordProjectIntegrationSchema>
export const DiscordProjectIntegrationSchema = t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("discord"),
github_installation_id: t.Null(),
guild_id: t.Union([
t.String(),
t.Null()
]),
slack_installation_id: t.Null(),
config: t.Object({
channel_id: t.String()
})
})

export type SlackProjectIntegrationSchema = Static<typeof SlackProjectIntegrationSchema>
export const SlackProjectIntegrationSchema = t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("slack"),
github_installation_id: t.Null(),
guild_id: t.Null(),
slack_installation_id: t.Union([
t.String(),
t.Null()
]),
config: t.Object({
channel_id: t.String()
})
})

export type ProjectIntegrationSchema = Static<typeof ProjectIntegrationSchema>
export const ProjectIntegrationSchema = t.Union([
t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("github"),
github_installation_id: t.Union([
t.String(),
t.Null()
]),
guild_id: t.Null(),
slack_installation_id: t.Null(),
config: t.Object({
repo_full_name: t.Union([
t.String(),
t.Null()
])
})
}),
t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("discord"),
github_installation_id: t.Null(),
guild_id: t.Union([
t.String(),
t.Null()
]),
slack_installation_id: t.Null(),
config: t.Object({
channel_id: t.String()
})
}),
t.Object({
id: t.String(),
project_id: t.String(),
created_at: t.Date(),
updated_at: t.Date(),
kind: t.Literal("slack"),
github_installation_id: t.Null(),
guild_id: t.Null(),
slack_installation_id: t.Union([
t.String(),
t.Null()
]),
config: t.Object({
channel_id: t.String()
})
})
])

export type ProjectSchema = Static<typeof ProjectSchema>
export const ProjectSchema = t.Object({
id: t.String(),
organization_id: t.String(),
name: t.String(),
allowed_origins: t.Array(t.String()),
created_at: t.Date(),
updated_at: t.Date()
})

export type ProjectToolkitBindingSchema = Static<typeof ProjectToolkitBindingSchema>
export const ProjectToolkitBindingSchema = t.Object({
id: t.String(),
project_id: t.String(),
organization_toolkit_connection_id: t.String(),
created_at: t.Date()
})

export type RepoScanVerdict = Static<typeof RepoScanVerdict>
export const RepoScanVerdict = t.Union([
t.Literal("supported"),
t.Literal("not_supported"),
t.Literal("unclear")
])

export type RepoScanSchema = Static<typeof RepoScanSchema>
export const RepoScanSchema = t.Object({
id: t.String(),
slug: t.String(),
name: t.String(),
logo_url: t.Union([
t.String(),
t.Null()
]),
repository: t.String(),
commit_sha: t.String(),
sdk_version: t.String(),
report: t.Object({
version: t.Literal(1),
monorepo: t.Boolean(),
packageManager: t.Union([
t.Object({
value: t.Union([
t.Literal("bun"),
t.Literal("npm"),
t.Literal("pnpm"),
t.Literal("yarn")
]),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
apps: t.Array(t.Object({
name: t.String(),
path: t.String(),
verdict: t.Union([
t.Literal("supported"),
t.Literal("not_supported"),
t.Literal("unclear")
]),
findings: t.Array(t.Object({
severity: t.Union([
t.Literal("blocker"),
t.Literal("caveat")
]),
message: t.String()
})),
runtime: t.Union([
t.Object({
value: t.Object({
name: t.String(),
version: t.Union([
t.String(),
t.Null()
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
frameworks: t.Array(t.Object({
value: t.Object({
name: t.String(),
version: t.Union([
t.String(),
t.Null()
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
})),
startCommand: t.Union([
t.Object({
value: t.String(),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
build: t.Union([
t.Object({
value: t.Object({
tool: t.String(),
output: t.Union([
t.Literal("source"),
t.Literal("unbundled"),
t.Literal("bundled")
])
}),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
deployment: t.Union([
t.Object({
value: t.Union([
t.Literal("serverless"),
t.Literal("long_running")
]),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
}),
t.Null()
]),
observability: t.Array(t.Object({
value: t.String(),
source: t.Union([
t.Literal("inferred"),
t.Literal("detected")
]),
evidence: t.Array(t.Object({
file: t.String(),
line: t.Optional(t.Union([
t.Number(),
t.Undefined()
]))
}))
})),
sourceRoots: t.Array(t.String()),
agentNotes: t.Array(t.String()),
setup: t.Union([
t.Object({
integration: t.Union([
t.Literal("node"),
t.Literal("elysia"),
t.Literal("express"),
t.Literal("fastify"),
t.Literal("hono"),
t.Literal("koa"),
t.Literal("sveltekit")
]),
method: t.Union([
t.Literal("bun_preload"),
t.Literal("node_preload"),
t.Literal("compiled_output"),
t.Literal("vite_plugin"),
t.Literal("bundler_plugin"),
t.Literal("esbuild_plugin")
])
}),
t.Null()
]),
functions: t.Union([
t.Object({
total: t.Number(),
instrumentable: t.Number(),
skippedByReason: t.Record(t.String(), t.Number())
}),
t.Null()
])
}))
}),
scanned_at: t.Date(),
published_at: t.Union([
t.Date(),
t.Null()
]),
created_at: t.Date(),
updated_at: t.Date()
})

export type DeployResolvedVia = Static<typeof DeployResolvedVia>
export const DeployResolvedVia = t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence")
])

export type FixResolvedVia = Static<typeof FixResolvedVia>
export const FixResolvedVia = t.Union([
t.Literal("ancestry"),
t.Literal("marker"),
t.Literal("pr_ref"),
t.Literal("silence"),
t.Literal("stale")
])

export type SdkInstanceSchema = Static<typeof SdkInstanceSchema>
export const SdkInstanceSchema = t.Object({
project_id: t.String(),
instance_id: t.String(),
organization_id: t.String(),
environment: t.Union([
t.Literal("production"),
t.Literal("local"),
t.Literal("staging")
]),
sdk_name: t.String(),
sdk_version: t.String(),
release: t.String(),
pid: t.Union([
t.Number(),
t.Null()
]),
started_at: t.Date(),
last_seen_at: t.Date(),
reported_mode: t.Union([
t.Literal("full"),
t.Literal("adaptive")
]),
reported_settings: t.Object({
recorder_enabled: t.Optional(t.Union([
t.Boolean(),
t.Undefined()
])),
fullCaptureDurationMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxEventsPerExecution: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxCapturedCallsPerFunction: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxActiveMemoryBytes: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxExecutionHoldMs: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxRetainedErrorRecordings: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxDepth: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxObjectKeys: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxArrayElements: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxStringLength: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
maxSerializedValueBytes: t.Optional(t.Union([
t.Number(),
t.Undefined()
])),
excludeSources: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
])),
redactKeys: t.Optional(t.Union([
t.Array(t.String()),
t.Undefined()
]))
}),
capabilities: t.Array(t.String())
})

export type SessionSchema = Static<typeof SessionSchema>
export const SessionSchema = t.Object({
id: t.String(),
expiresAt: t.Date(),
token: t.String(),
createdAt: t.Date(),
updatedAt: t.Date(),
ipAddress: t.Union([
t.String(),
t.Null()
]),
userAgent: t.Union([
t.String(),
t.Null()
]),
userId: t.String(),
activeOrganizationId: t.Union([
t.String(),
t.Null()
])
})

export type SlackInstallationSchema = Static<typeof SlackInstallationSchema>
export const SlackInstallationSchema = t.Object({
id: t.String(),
organization_id: t.String(),
team_id: t.String(),
team_name: t.String(),
bot_user_id: t.String(),
encrypted_bot_token: t.String(),
created_at: t.Date(),
updated_at: t.Date()
})

export type SourceFileSchema = Static<typeof SourceFileSchema>
export const SourceFileSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
release: t.String(),
path: t.String(),
content: t.Union([
t.String(),
t.Null()
]),
fetched_at: t.Date(),
expires_at: t.Date(),
created_at: t.Date()
})

export type SubscriptionSchema = Static<typeof SubscriptionSchema>
export const SubscriptionSchema = t.Object({
id: t.String(),
plan: t.String(),
referenceId: t.String(),
stripeCustomerId: t.Union([
t.String(),
t.Null()
]),
stripeSubscriptionId: t.Union([
t.String(),
t.Null()
]),
status: t.Union([
t.Literal("active"),
t.Literal("canceled"),
t.Literal("incomplete"),
t.Literal("incomplete_expired"),
t.Literal("past_due"),
t.Literal("paused"),
t.Literal("trialing"),
t.Literal("unpaid")
]),
periodStart: t.Union([
t.Date(),
t.Null()
]),
periodEnd: t.Union([
t.Date(),
t.Null()
]),
trialStart: t.Union([
t.Date(),
t.Null()
]),
trialEnd: t.Union([
t.Date(),
t.Null()
]),
cancelAtPeriodEnd: t.Union([
t.Boolean(),
t.Null()
]),
cancelAt: t.Union([
t.Date(),
t.Null()
]),
canceledAt: t.Union([
t.Date(),
t.Null()
]),
endedAt: t.Union([
t.Date(),
t.Null()
]),
seats: t.Union([
t.Number(),
t.Null()
]),
billingInterval: t.Union([
t.String(),
t.Null()
]),
stripeScheduleId: t.Union([
t.String(),
t.Null()
]),
planChangedAt: t.Union([
t.Date(),
t.Null()
])
})

export type VerificationSchema = Static<typeof VerificationSchema>
export const VerificationSchema = t.Object({
id: t.String(),
identifier: t.String(),
value: t.String(),
expiresAt: t.Date(),
createdAt: t.Date(),
updatedAt: t.Date()
})

export type InvestigationSchema = Static<typeof InvestigationSchema>
export const InvestigationSchema = t.Object({
id: t.String(),
organization_id: t.String(),
project_id: t.String(),
conversation_id: t.Union([
t.String(),
t.Null()
]),
error_group_id: t.String(),
previous_investigation_id: t.Union([
t.String(),
t.Null()
]),
trigger_reason: t.Union([
t.Literal("regression"),
t.Literal("new_fingerprint")
]),
status: t.Union([
t.Literal("pending"),
t.Literal("running"),
t.Literal("completed"),
t.Literal("failed")
]),
confidence: t.Union([
t.Literal("low"),
t.Literal("high"),
t.Literal("medium"),
t.Null()
]),
summary: t.Union([
t.String(),
t.Null()
]),
deploy_id: t.String(),
agent_version: t.String(),
notified_at: t.Union([
t.Date(),
t.Null()
]),
remediation_type: t.Union([
t.Literal("code_fix"),
t.Literal("operational"),
t.Literal("external"),
t.Literal("transient"),
t.Null()
]),
fix_pr_number: t.Union([
t.Number(),
t.Null()
]),
fix_pr_revision_id: t.Union([
t.String(),
t.Null()
]),
started_at: t.Union([
t.Date(),
t.Null()
]),
claim_generation: t.Number(),
retry_count: t.Number(),
created_at: t.Date(),
completed_at: t.Union([
t.Date(),
t.Null()
])
})