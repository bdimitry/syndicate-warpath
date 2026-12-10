CREATE TABLE IF NOT EXISTS public.site_visits (
    day date PRIMARY KEY,
    views bigint NOT NULL
);
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_visits FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
    FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT FROM pg_roles WHERE rolname = role_name) THEN
            EXECUTE format('REVOKE ALL ON public.site_visits FROM %I', role_name);
        END IF;
    END LOOP;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'syndicate_api') THEN
        GRANT SELECT, INSERT, UPDATE ON public.site_visits TO syndicate_api;
        DROP POLICY IF EXISTS visit_api ON public.site_visits;
        CREATE POLICY visit_api ON public.site_visits TO syndicate_api USING (true) WITH CHECK (true);
    END IF;
END $$;
