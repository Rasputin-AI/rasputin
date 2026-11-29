-- migrate:up

CREATE TABLE public.jwks (
    id text NOT NULL PRIMARY KEY,
    "publicKey" text NOT NULL,
    "privateKey" text NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "expiresAt" timestamp with time zone,
    alg text,
    crv text
);

CREATE TABLE public."oauthClient" (
    id text NOT NULL PRIMARY KEY,
    "clientId" text NOT NULL UNIQUE,
    "clientSecret" text,
    "clientDiscoveryId" text,
    disabled boolean,
    "skipConsent" boolean,
    "enableEndSession" boolean,
    "subjectType" text,
    scopes jsonb,
    "clientCredentialsScopes" jsonb,
    "userId" text REFERENCES public."user"(id) ON DELETE CASCADE,
    "createdAt" timestamp with time zone,
    "updatedAt" timestamp with time zone,
    name text,
    uri text,
    icon text,
    contacts jsonb,
    tos text,
    policy text,
    "softwareId" text,
    "softwareVersion" text,
    "softwareStatement" text,
    "redirectUris" jsonb NOT NULL,
    "postLogoutRedirectUris" jsonb,
    "backchannelLogoutUri" text,
    "backchannelLogoutSessionRequired" boolean,
    "tokenEndpointAuthMethod" text,
    "applicationType" text,
    jwks text,
    "jwksUri" text,
    "grantTypes" jsonb,
    "responseTypes" jsonb,
    "requirePKCE" boolean,
    "dpopBoundAccessTokens" boolean,
    "referenceId" text,
    metadata jsonb
);

CREATE TABLE public."oauthResource" (
    id text NOT NULL PRIMARY KEY,
    identifier text NOT NULL UNIQUE,
    name text NOT NULL,
    "accessTokenTtl" integer,
    "refreshTokenTtl" integer,
    "signingAlgorithm" text,
    "signingKeyId" text,
    "allowedScopes" jsonb,
    "customClaims" jsonb,
    "dpopBoundAccessTokensRequired" boolean,
    disabled boolean,
    "createdAt" timestamp with time zone,
    "updatedAt" timestamp with time zone,
    "policyVersion" integer,
    metadata jsonb
);

CREATE TABLE public."oauthClientResource" (
    id text NOT NULL PRIMARY KEY,
    "clientId" text NOT NULL REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE,
    "resourceId" text NOT NULL REFERENCES public."oauthResource"(identifier) ON DELETE CASCADE,
    metadata jsonb,
    "createdAt" timestamp with time zone
);

CREATE TABLE public."oauthRefreshToken" (
    id text NOT NULL PRIMARY KEY,
    token text NOT NULL UNIQUE,
    "clientId" text NOT NULL REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE,
    "sessionId" text REFERENCES public.session(id) ON DELETE SET NULL,
    "userId" text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
    "referenceId" text,
    "authorizationCodeId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    revoked timestamp with time zone,
    "rotatedAt" timestamp with time zone,
    "rotationReplayResponse" text,
    "rotationReplayExpiresAt" timestamp with time zone,
    "authTime" timestamp with time zone,
    confirmation jsonb,
    scopes jsonb NOT NULL
);

CREATE TABLE public."oauthAccessToken" (
    id text NOT NULL PRIMARY KEY,
    token text NOT NULL UNIQUE,
    "clientId" text NOT NULL REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE,
    "sessionId" text REFERENCES public.session(id) ON DELETE SET NULL,
    "userId" text REFERENCES public."user"(id) ON DELETE CASCADE,
    "referenceId" text,
    "authorizationCodeId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    "refreshId" text REFERENCES public."oauthRefreshToken"(id) ON DELETE CASCADE,
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    revoked timestamp with time zone,
    confirmation jsonb,
    scopes jsonb NOT NULL
);

CREATE TABLE public."oauthConsent" (
    id text NOT NULL PRIMARY KEY,
    "clientId" text NOT NULL REFERENCES public."oauthClient"("clientId") ON DELETE CASCADE,
    "userId" text REFERENCES public."user"(id) ON DELETE CASCADE,
    "referenceId" text,
    resources jsonb,
    "requestedUserInfoClaims" jsonb,
    scopes jsonb NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);

CREATE TABLE public."oauthClientAssertion" (
    id text NOT NULL PRIMARY KEY,
    "expiresAt" timestamp with time zone NOT NULL
);

CREATE INDEX "oauthClient_userId_idx" ON public."oauthClient" ("userId");

CREATE INDEX "oauthClientResource_clientId_idx" ON public."oauthClientResource" ("clientId");

CREATE INDEX "oauthClientResource_resourceId_idx" ON public."oauthClientResource" ("resourceId");

CREATE UNIQUE INDEX "oauthClientResource_clientId_resourceId_uidx"
    ON public."oauthClientResource" ("clientId", "resourceId");

CREATE INDEX "oauthRefreshToken_clientId_idx" ON public."oauthRefreshToken" ("clientId");

CREATE INDEX "oauthRefreshToken_sessionId_idx" ON public."oauthRefreshToken" ("sessionId");

CREATE INDEX "oauthRefreshToken_userId_idx" ON public."oauthRefreshToken" ("userId");

CREATE INDEX "oauthRefreshToken_authorizationCodeId_idx"
    ON public."oauthRefreshToken" ("authorizationCodeId");

CREATE INDEX "oauthAccessToken_clientId_idx" ON public."oauthAccessToken" ("clientId");

CREATE INDEX "oauthAccessToken_sessionId_idx" ON public."oauthAccessToken" ("sessionId");

CREATE INDEX "oauthAccessToken_userId_idx" ON public."oauthAccessToken" ("userId");

CREATE INDEX "oauthAccessToken_authorizationCodeId_idx"
    ON public."oauthAccessToken" ("authorizationCodeId");

CREATE INDEX "oauthAccessToken_refreshId_idx" ON public."oauthAccessToken" ("refreshId");

CREATE INDEX "oauthConsent_clientId_idx" ON public."oauthConsent" ("clientId");

CREATE INDEX "oauthConsent_userId_idx" ON public."oauthConsent" ("userId");

-- migrate:down

DROP TABLE IF EXISTS public."oauthAccessToken";
DROP TABLE IF EXISTS public."oauthRefreshToken";
DROP TABLE IF EXISTS public."oauthConsent";
DROP TABLE IF EXISTS public."oauthClientResource";
DROP TABLE IF EXISTS public."oauthClientAssertion";
DROP TABLE IF EXISTS public."oauthClient";
DROP TABLE IF EXISTS public."oauthResource";
DROP TABLE IF EXISTS public.jwks;
