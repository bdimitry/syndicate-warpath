CREATE OR REPLACE FUNCTION sorted_skill_ids(skills jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT jsonb_agg(skill ORDER BY skill COLLATE "C")
    FROM jsonb_array_elements_text(skills) AS entries(skill)
$$;

CREATE OR REPLACE FUNCTION build_role_key(role_data jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT jsonb_build_array(role_data->'officer', role_data->'item',
                             sorted_skill_ids(role_data->'skills'))
$$;

CREATE OR REPLACE FUNCTION build_composition(document jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
    SELECT jsonb_build_array(document->'unit', build_role_key(document->'commander'),
                             build_role_key(document->'adjutant'))
$$;

CREATE TABLE IF NOT EXISTS builds (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    data jsonb NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS builds_composition_idx ON builds (build_composition(data));
ALTER TABLE builds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE builds FROM PUBLIC;
DROP POLICY IF EXISTS builds_public_read ON builds;
CREATE POLICY builds_public_read ON builds FOR SELECT USING (true);
DO $$
DECLARE reader text;
BEGIN
    FOREACH reader IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = reader) THEN
            EXECUTE format('REVOKE ALL ON TABLE builds FROM %I', reader);
            EXECUTE format('GRANT SELECT ON TABLE builds TO %I', reader);
        END IF;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='syndicate_api') THEN
        GRANT DELETE ON builds TO syndicate_api;
        DROP POLICY IF EXISTS builds_admin_delete ON builds;
        CREATE POLICY builds_admin_delete ON builds FOR DELETE TO syndicate_api USING (true);
    END IF;
END
$$;
NOTIFY pgrst, 'reload schema';
