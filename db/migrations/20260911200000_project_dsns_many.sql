-- migrate:up

ALTER TABLE public.project_dsns
    DROP CONSTRAINT IF EXISTS project_dsns_project_id_key;

CREATE INDEX IF NOT EXISTS project_dsns_project_id_idx
    ON public.project_dsns USING btree (project_id);

-- migrate:down

DROP INDEX IF EXISTS public.project_dsns_project_id_idx;

DELETE FROM public.project_dsns a
    USING public.project_dsns b
    WHERE a.project_id = b.project_id
      AND a.ctid < b.ctid;

ALTER TABLE public.project_dsns
    ADD CONSTRAINT project_dsns_project_id_key UNIQUE (project_id);
