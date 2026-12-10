CREATE TABLE IF NOT EXISTS skill_analogs (
    first_id text COLLATE "C" NOT NULL,
    second_id text COLLATE "C" NOT NULL,
    PRIMARY KEY(first_id,second_id),
    CHECK(first_id < second_id)
);
ALTER TABLE skill_analogs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS analogs_read ON skill_analogs;
CREATE POLICY analogs_read ON skill_analogs FOR SELECT USING (true);
REVOKE ALL ON skill_analogs FROM PUBLIC;
DO $$
DECLARE reader text;
BEGIN
    FOREACH reader IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=reader) THEN
            EXECUTE format('REVOKE ALL ON skill_analogs FROM %I',reader);
            EXECUTE format('GRANT SELECT ON skill_analogs TO %I',reader);
        END IF;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='syndicate_api') THEN
        GRANT SELECT,INSERT,DELETE ON skill_analogs TO syndicate_api;
        DROP POLICY IF EXISTS analogs_admin ON skill_analogs;
        CREATE POLICY analogs_admin ON skill_analogs TO syndicate_api USING (true) WITH CHECK (true);
    END IF;
END $$;
NOTIFY pgrst,'reload schema';
CREATE OR REPLACE FUNCTION public.same_or_analog(a text,b text)
RETURNS boolean LANGUAGE sql STABLE STRICT AS $$
    SELECT a=b OR EXISTS (
        SELECT 1 FROM public.skill_analogs
        WHERE first_id=least(a COLLATE "C",b) AND second_id=greatest(a COLLATE "C",b)
    )
$$;

-- Roles have zero, one or two additional skills. Compare distinct slots in both possible orders.
CREATE OR REPLACE FUNCTION public.equivalent_role(a jsonb,b jsonb)
RETURNS boolean LANGUAGE sql STABLE STRICT AS $$
    SELECT a->'officer'=b->'officer' AND a->'item'=b->'item'
       AND jsonb_array_length(a->'skills')=jsonb_array_length(b->'skills')
       AND CASE jsonb_array_length(a->'skills')
           WHEN 0 THEN true
           WHEN 1 THEN public.same_or_analog(a#>>'{skills,0}',b#>>'{skills,0}')
           WHEN 2 THEN
               (public.same_or_analog(a#>>'{skills,0}',b#>>'{skills,0}') AND public.same_or_analog(a#>>'{skills,1}',b#>>'{skills,1}'))
               OR (public.same_or_analog(a#>>'{skills,0}',b#>>'{skills,1}') AND public.same_or_analog(a#>>'{skills,1}',b#>>'{skills,0}'))
           ELSE false END
$$;
