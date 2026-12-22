-- Apply as a migration owner. The separate NOLOGIN group tlws_api must already exist.
REVOKE ALL ON SCHEMA tlws FROM PUBLIC;
GRANT USAGE ON SCHEMA tlws TO tlws_api;
CREATE TABLE tlws.campaigns (
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    creation_id uuid NOT NULL,
    revision bigint NOT NULL CHECK (revision BETWEEN 0 AND 9007199254740990),
    release text NOT NULL,
    story text NOT NULL,
    simulation text NOT NULL,
    seed bigint NOT NULL CHECK (seed BETWEEN 0 AND 4294967295),
    state jsonb NOT NULL,
    PRIMARY KEY (owner_id, id),
    UNIQUE (owner_id, creation_id),
    CHECK (state ?& ARRAY['id','revision','release','story','simulation','seed']),
    CHECK (state->>'id' = id::text AND (state->>'revision')::bigint = revision),
    CHECK (state->>'release' = release AND state->>'story' = story AND state->>'simulation' = simulation),
    CHECK ((state->>'seed')::bigint = seed AND NOT (state ? 'journal'))
);

CREATE TABLE tlws.actions (
    owner_id uuid NOT NULL,
    campaign_id uuid NOT NULL,
    action_id uuid NOT NULL,
    revision bigint NOT NULL,
    command jsonb NOT NULL CHECK (command ? 'type' AND command->>'type' NOT IN ('annotate','erase','bookmark')),
    request_digest bytea NOT NULL CHECK (octet_length(request_digest) = 32),
    receipt jsonb NOT NULL,
    PRIMARY KEY (owner_id, campaign_id, action_id),
    UNIQUE (owner_id, campaign_id, revision),
    FOREIGN KEY (owner_id, campaign_id) REFERENCES tlws.campaigns,
    CHECK ((receipt->>'revision')::bigint = revision)
);

-- Reconsidering a finding at the second visit creates a revision of the recorded interpretation.
CREATE TABLE tlws.evidence (
    owner_id uuid NOT NULL,
    campaign_id uuid NOT NULL,
    evidence_id text NOT NULL,
    revision bigint NOT NULL,
    observation jsonb NOT NULL,
    PRIMARY KEY (owner_id, campaign_id, evidence_id, revision),
    FOREIGN KEY (owner_id, campaign_id, revision) REFERENCES tlws.actions (owner_id, campaign_id, revision),
    CHECK (observation->>'id' = evidence_id AND observation->>'status' = 'simulated')
);

-- Each of the four signals is visible once. Drive arrivals from the mission clock alone.
CREATE TABLE tlws.letters (
    owner_id uuid NOT NULL,
    campaign_id uuid NOT NULL,
    signal text NOT NULL CHECK (signal IN ('drawing','report','reply','bulletin')),
    revision bigint NOT NULL,
    emission double precision NOT NULL,
    reception double precision NOT NULL CHECK (reception >= emission),
    payload jsonb NOT NULL,
    PRIMARY KEY (owner_id, campaign_id, signal),
    FOREIGN KEY (owner_id, campaign_id, revision) REFERENCES tlws.actions (owner_id, campaign_id, revision)
);

GRANT SELECT, INSERT ON tlws.campaigns, tlws.actions, tlws.evidence, tlws.letters TO tlws_api;
GRANT UPDATE (state, revision) ON tlws.campaigns TO tlws_api;

DO $$
DECLARE
    item text;
BEGIN
    FOREACH item IN ARRAY ARRAY['campaigns','actions','evidence','letters'] LOOP
        EXECUTE format('ALTER TABLE tlws.%I ENABLE ROW LEVEL SECURITY', item);
        EXECUTE format('ALTER TABLE tlws.%I FORCE ROW LEVEL SECURITY', item);
        EXECUTE format(
            'CREATE POLICY own_campaign ON tlws.%I TO tlws_api
             USING (owner_id = nullif(current_setting(''tlws.owner'', true), '''')::uuid)
             WITH CHECK (owner_id = nullif(current_setting(''tlws.owner'', true), '''')::uuid)', item
        );
    END LOOP;
END $$;
