ALTER TABLE public.site_visits ADD COLUMN IF NOT EXISTS visitors bigint;
CREATE TABLE IF NOT EXISTS public.daily_visitor_ids (
    day date NOT NULL,
    visitor uuid NOT NULL,
    PRIMARY KEY(day, visitor)
);
ALTER TABLE public.daily_visitor_ids ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_visitor_ids FROM PUBLIC;
DO $$
DECLARE role_name text;
BEGIN
    FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT FROM pg_roles WHERE rolname = role_name) THEN
            EXECUTE format('REVOKE ALL ON public.daily_visitor_ids FROM %I', role_name);
        END IF;
    END LOOP;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'syndicate_api') THEN
        GRANT SELECT, INSERT, DELETE ON public.daily_visitor_ids TO syndicate_api;
        DROP POLICY IF EXISTS visitor_api ON public.daily_visitor_ids;
        CREATE POLICY visitor_api ON public.daily_visitor_ids TO syndicate_api USING (true) WITH CHECK (true);
    END IF;
END $$;
