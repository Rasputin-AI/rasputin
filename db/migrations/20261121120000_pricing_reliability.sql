-- migrate:up

CREATE TABLE public.organization_plan_transition (
    organization_id text NOT NULL,
    subscription_id text NOT NULL,
    from_plan text NOT NULL,
    to_plan text NOT NULL,
    period_start timestamptz NOT NULL,
    period_end timestamptz NOT NULL,
    detected_at timestamptz NOT NULL DEFAULT now(),
    effective_at timestamptz,
    CONSTRAINT organization_plan_transition_pkey
        PRIMARY KEY (organization_id, period_start, from_plan, to_plan),
    CONSTRAINT organization_plan_transition_organization_id_fkey
        FOREIGN KEY (organization_id) REFERENCES public.organization(id) ON DELETE CASCADE,
    CONSTRAINT organization_plan_transition_from_plan_check CHECK (length(from_plan) > 0),
    CONSTRAINT organization_plan_transition_to_plan_check CHECK (length(to_plan) > 0),
    CONSTRAINT organization_plan_transition_subscription_id_check CHECK (length(subscription_id) > 0)
);

CREATE FUNCTION public.record_organization_plan_transition() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.plan IS DISTINCT FROM OLD.plan
        AND NEW."periodStart" IS NOT NULL
        AND NEW."periodEnd" IS NOT NULL
        AND NEW."referenceId" IS NOT NULL
        AND NEW."periodStart" IS NOT DISTINCT FROM OLD."periodStart"
    THEN
        INSERT INTO public.organization_plan_transition (
            organization_id,
            subscription_id,
            from_plan,
            to_plan,
            period_start,
            period_end
        ) VALUES (
            NEW."referenceId",
            NEW.id,
            OLD.plan,
            NEW.plan,
            NEW."periodStart",
            NEW."periodEnd"
        )
        ON CONFLICT (organization_id, period_start, from_plan, to_plan) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER subscription_record_plan_transition
AFTER UPDATE OF plan ON public.subscription
FOR EACH ROW
EXECUTE PROCEDURE public.record_organization_plan_transition();

ALTER TABLE public.organization_metrics_storage_invoice
    ADD COLUMN settled_at timestamptz;

-- migrate:down

ALTER TABLE public.organization_metrics_storage_invoice
    DROP COLUMN IF EXISTS settled_at;

DROP TRIGGER IF EXISTS subscription_record_plan_transition ON public.subscription;
DROP FUNCTION IF EXISTS public.record_organization_plan_transition();
DROP TABLE IF EXISTS public.organization_plan_transition;
