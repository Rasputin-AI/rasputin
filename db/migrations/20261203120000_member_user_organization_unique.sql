-- migrate:up

CREATE UNIQUE INDEX IF NOT EXISTS "member_userId_organizationId_uidx"
	ON public.member ("userId", "organizationId");

-- migrate:down

DROP INDEX IF EXISTS public."member_userId_organizationId_uidx";
