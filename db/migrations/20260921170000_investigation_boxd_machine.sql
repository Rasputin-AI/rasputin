-- migrate:up

ALTER TABLE public.investigations
    ADD COLUMN boxd_machine_id text;

CREATE UNIQUE INDEX investigations_boxd_machine_id_idx
    ON public.investigations (boxd_machine_id)
    WHERE boxd_machine_id IS NOT NULL;

-- migrate:down

DROP INDEX IF EXISTS public.investigations_boxd_machine_id_idx;

ALTER TABLE public.investigations
    DROP COLUMN IF EXISTS boxd_machine_id;
