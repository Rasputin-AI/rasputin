CREATE TYPE environment AS ENUM ('local', 'staging', 'production');
CREATE TYPE conversation_status AS ENUM ('closed', 'open');
CREATE TYPE organization_credit_ledger_kind AS ENUM (
	'included_grant', 'included_expire', 'purchase', 'debit', 'hold', 'hold_release', 'refund'
);
CREATE TYPE organization_credit_ledger_bucket AS ENUM ('included', 'purchased');
CREATE TYPE organization_credit_ledger_source AS ENUM ('period', 'topup', 'llm', 'sandbox', 'hold');

CREATE TABLE organization (
	id text PRIMARY KEY,
	name text NOT NULL,
	slug text NOT NULL UNIQUE,
	"createdAt" timestamptz NOT NULL DEFAULT now(),
	"stripeCustomerId" text,
	usage_exempt boolean NOT NULL DEFAULT false
);

CREATE TABLE project (
	id text PRIMARY KEY,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	name text NOT NULL,
	UNIQUE (id, organization_id)
);

CREATE TABLE instrumentation_manifests (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
	release text NOT NULL,
	sources jsonb NOT NULL DEFAULT '[]'::jsonb,
	source_roots jsonb,
	schema_version integer NOT NULL DEFAULT 1,
	path_index jsonb NOT NULL DEFAULT '{}',
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now(),
	UNIQUE (project_id, release)
);

CREATE TABLE "user" (
	id text PRIMARY KEY,
	email text NOT NULL
);

CREATE TABLE member (
	id text PRIMARY KEY,
	"organizationId" text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	"userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
	role text NOT NULL,
	"createdAt" timestamptz NOT NULL DEFAULT now(),
	UNIQUE ("userId", "organizationId")
);

CREATE TABLE subscription (
	id text PRIMARY KEY,
	"referenceId" text NOT NULL,
	plan text NOT NULL,
	status text NOT NULL,
	"periodStart" timestamptz,
	"periodEnd" timestamptz,
	"planChangedAt" timestamptz,
	"cancelAtPeriodEnd" boolean,
	"cancelAt" timestamptz,
	"stripeSubscriptionId" text,
	"stripeScheduleId" text,
	"stripeCustomerId" text
);

CREATE TABLE conversations (
	id text PRIMARY KEY,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	project_id text,
	agent_key text NOT NULL,
	status conversation_status NOT NULL DEFAULT 'open',
	boxd_machine_id text,
	opencode_server_url text,
	opencode_session_id text,
	composio_mcp_url text,
	UNIQUE (id, organization_id)
);

ALTER TABLE conversations
	ADD CONSTRAINT conversations_project_id_organization_id_fkey
	FOREIGN KEY (project_id, organization_id) REFERENCES project(id, organization_id)
	ON DELETE CASCADE;

CREATE TABLE investigations (
	id text PRIMARY KEY,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
	conversation_id text,
	status text NOT NULL,
	claim_generation integer NOT NULL DEFAULT 0,
	retry_count integer NOT NULL DEFAULT 0,
	started_at timestamptz,
	completed_at timestamptz
);

ALTER TABLE investigations
	ADD CONSTRAINT investigations_conversation_id_fkey
	FOREIGN KEY (conversation_id, organization_id) REFERENCES conversations(id, organization_id)
	ON DELETE SET NULL (conversation_id);

CREATE TABLE conversation_messages (
	id text PRIMARY KEY,
	conversation_id text NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
	role text NOT NULL,
	status text,
	reply_to_message_id text,
	position integer,
	content jsonb,
	source_message_ids text[] NOT NULL DEFAULT '{}',
	sender_type text,
	sender_user_id text,
	sender_agent_key text,
	started_at timestamptz,
	error jsonb
);

CREATE TABLE organization_credit_account (
	organization_id text PRIMARY KEY REFERENCES organization(id) ON DELETE CASCADE,
	included_available_usd numeric(12, 4) NOT NULL DEFAULT 0,
	purchased_available_usd numeric(12, 4) NOT NULL DEFAULT 0,
	included_period_start timestamptz,
	CONSTRAINT organization_credit_account_included_available_usd_check
		CHECK (included_available_usd >= 0),
	CONSTRAINT organization_credit_account_purchased_available_usd_check
		CHECK (purchased_available_usd >= 0)
);

CREATE TABLE organization_credit_ledger (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	kind organization_credit_ledger_kind NOT NULL,
	bucket organization_credit_ledger_bucket NOT NULL,
	source organization_credit_ledger_source NOT NULL,
	amount_usd numeric(12, 4) NOT NULL,
	idempotency_key text NOT NULL UNIQUE,
	investigation_id text REFERENCES investigations(id) ON DELETE SET NULL,
	conversation_message_id text,
	stripe_checkout_session_id text,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT organization_credit_ledger_idempotency_key_check CHECK (length(idempotency_key) > 0)
);

CREATE TABLE organization_usage_topup (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	stripe_checkout_session_id text NOT NULL UNIQUE,
	paid_usd numeric(12, 4) NOT NULL,
	credit_usd numeric(12, 4) NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT organization_usage_topup_stripe_checkout_session_id_check
		CHECK (length(stripe_checkout_session_id) > 0),
	CONSTRAINT organization_usage_topup_paid_usd_check CHECK (paid_usd > 0),
	CONSTRAINT organization_usage_topup_credit_usd_check CHECK (credit_usd > 0)
);

CREATE TABLE organization_sandbox_usage (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	investigation_id text REFERENCES investigations(id) ON DELETE SET NULL,
	boxd_machine_id text NOT NULL,
	window_start timestamptz NOT NULL,
	window_end timestamptz NOT NULL,
	cost_micro bigint NOT NULL,
	currency text NOT NULL DEFAULT 'USD',
	cost_usd numeric(12, 4) NOT NULL,
	UNIQUE (boxd_machine_id, window_end),
	CONSTRAINT organization_sandbox_usage_boxd_machine_id_check CHECK (length(boxd_machine_id) > 0),
	CONSTRAINT organization_sandbox_usage_cost_micro_check CHECK (cost_micro >= 0),
	CONSTRAINT organization_sandbox_usage_cost_usd_check CHECK (cost_usd >= 0),
	CONSTRAINT organization_sandbox_usage_window_check CHECK (window_end >= window_start)
);

CREATE TABLE organization_sandbox_cleanup (
	boxd_machine_id text PRIMARY KEY,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT organization_sandbox_cleanup_boxd_machine_id_check CHECK (length(boxd_machine_id) > 0)
);

CREATE TABLE organization_metrics_storage (
	organization_id text PRIMARY KEY REFERENCES organization(id) ON DELETE CASCADE,
	used_bytes bigint NOT NULL DEFAULT 0,
	paused_at timestamptz,
	CONSTRAINT organization_metrics_storage_used_bytes_check CHECK (used_bytes >= 0)
);

CREATE TABLE organization_metrics_storage_sample (
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	sampled_at timestamptz NOT NULL,
	used_bytes bigint NOT NULL,
	included_bytes bigint NOT NULL,
	plan text NOT NULL,
	period_start timestamptz,
	period_end timestamptz,
	spend_limit_usd numeric(12, 4),
	PRIMARY KEY (organization_id, sampled_at),
	CONSTRAINT organization_metrics_storage_sample_used_bytes_check CHECK (used_bytes >= 0),
	CONSTRAINT organization_metrics_storage_sample_included_bytes_check CHECK (included_bytes >= 0),
	CONSTRAINT organization_metrics_storage_sample_plan_check CHECK (length(plan) > 0)
);

CREATE TABLE organization_metrics_storage_invoice (
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	period_start timestamptz NOT NULL,
	period_end timestamptz NOT NULL,
	amount_cents integer NOT NULL,
	stripe_invoice_id text,
	stripe_invoice_item_id text,
	created_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (organization_id, period_start),
	CONSTRAINT organization_metrics_storage_invoice_amount_cents_check CHECK (amount_cents > 0),
	CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_id_check
		CHECK (stripe_invoice_id IS NULL OR length(stripe_invoice_id) > 0),
	CONSTRAINT organization_metrics_storage_invoice_stripe_invoice_item_id_check
		CHECK (stripe_invoice_item_id IS NULL OR length(stripe_invoice_item_id) > 0)
);

CREATE TABLE organization_billing_settings (
	organization_id text PRIMARY KEY REFERENCES organization(id) ON DELETE CASCADE,
	metrics_storage_spend_limit_usd numeric(12, 4),
	CONSTRAINT organization_billing_settings_spend_limit_check
		CHECK (metrics_storage_spend_limit_usd IS NULL OR metrics_storage_spend_limit_usd >= 0)
);

CREATE TABLE organization_recording_period_usage (
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	period_start timestamptz NOT NULL,
	captured_count integer NOT NULL DEFAULT 0,
	PRIMARY KEY (organization_id, period_start),
	CONSTRAINT organization_recording_period_usage_captured_count_check CHECK (captured_count >= 0)
);

CREATE TABLE execution_recording_sessions (
	id text PRIMARY KEY,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
	environment environment NOT NULL,
	execution_key text NOT NULL,
	requested_count integer NOT NULL,
	status text NOT NULL,
	expires_at timestamptz NOT NULL,
	cancelled_at timestamptz,
	settings_overrides jsonb,
	created_by text,
	created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE execution_recordings (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	session_id text NOT NULL REFERENCES execution_recording_sessions(id) ON DELETE CASCADE,
	project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
	organization_id text NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
	environment environment NOT NULL DEFAULT 'production',
	execution_key text NOT NULL DEFAULT '',
	execution_id text NOT NULL,
	kind text NOT NULL DEFAULT 'http',
	request_method text,
	request_status integer,
	duration_ms integer,
	outcome text NOT NULL DEFAULT 'success',
	occurrence_id text,
	release text NOT NULL DEFAULT '',
	capture_completeness text NOT NULL DEFAULT 'complete',
	capture_reason text,
	function_values text NOT NULL DEFAULT 'none',
	state jsonb NOT NULL DEFAULT '{}',
	state_bytes integer NOT NULL DEFAULT 0,
	created_at timestamptz NOT NULL DEFAULT now(),
	UNIQUE (session_id, execution_id)
);

CREATE TABLE execution_recording_activations (
	project_id text NOT NULL,
	environment environment NOT NULL,
	execution_key text NOT NULL,
	organization_id text NOT NULL,
	duration_ms integer NOT NULL DEFAULT 0,
	activated_at timestamptz NOT NULL DEFAULT now(),
	expires_at timestamptz NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (project_id, environment, execution_key)
);

CREATE TABLE sdk_instances (
	project_id text NOT NULL,
	instance_id text NOT NULL,
	organization_id text NOT NULL,
	environment environment NOT NULL DEFAULT 'production',
	last_seen_at timestamptz NOT NULL,
	release text NOT NULL DEFAULT 'abcdef1',
	reported_mode text NOT NULL DEFAULT '',
	reported_settings jsonb NOT NULL DEFAULT '{}',
	sdk_name text NOT NULL DEFAULT '',
	sdk_version text NOT NULL DEFAULT '',
	started_at timestamptz NOT NULL DEFAULT now(),
	capabilities text[] NOT NULL DEFAULT '{}',
	pid integer,
	PRIMARY KEY (project_id, instance_id)
);

CREATE TABLE execution_types (
	id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
	project_id text NOT NULL REFERENCES project(id) ON DELETE CASCADE,
	environment environment NOT NULL,
	execution_key text NOT NULL,
	organization_id text NOT NULL,
	kind text NOT NULL,
	http_method text,
	route text,
	name text,
	first_seen_at timestamptz,
	last_seen_at timestamptz,
	UNIQUE (project_id, environment, execution_key),
	UNIQUE (id, project_id, environment)
);

CREATE FUNCTION enqueue_sandbox_cleanup_on_conversation_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
	IF OLD.boxd_machine_id IS NOT NULL THEN
		INSERT INTO organization_sandbox_cleanup (boxd_machine_id, organization_id)
		VALUES (OLD.boxd_machine_id, OLD.organization_id)
		ON CONFLICT (boxd_machine_id) DO NOTHING;
	END IF;
	RETURN OLD;
END;
$$;

CREATE TRIGGER conversations_enqueue_sandbox_cleanup
BEFORE DELETE ON conversations
FOR EACH ROW
EXECUTE PROCEDURE enqueue_sandbox_cleanup_on_conversation_delete();

CREATE FUNCTION delete_project_investigations_before_conversations()
RETURNS trigger
LANGUAGE plpgsql
SET search_path FROM CURRENT
AS $$
BEGIN
	DELETE FROM investigations WHERE project_id = OLD.id;
	DELETE FROM conversations WHERE project_id = OLD.id;
	RETURN OLD;
END;
$$;

CREATE TRIGGER project_delete_investigations_before_conversations
BEFORE DELETE ON project
FOR EACH ROW
EXECUTE PROCEDURE delete_project_investigations_before_conversations();
