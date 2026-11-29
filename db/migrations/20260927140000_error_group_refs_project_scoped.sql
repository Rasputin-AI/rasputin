-- migrate:up

ALTER TABLE ONLY public.error_group_refs
    DROP CONSTRAINT error_group_refs_pkey;

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_pkey PRIMARY KEY (project_id, grouping_ref);

-- migrate:down

ALTER TABLE ONLY public.error_group_refs
    DROP CONSTRAINT error_group_refs_pkey;

ALTER TABLE ONLY public.error_group_refs
    ADD CONSTRAINT error_group_refs_pkey PRIMARY KEY (grouping_ref);
