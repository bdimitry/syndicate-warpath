CREATE TABLE IF NOT EXISTS public.archived_guide_variants (
    anchor text NOT NULL,
    variant text NOT NULL,
    PRIMARY KEY(anchor,variant)
);
ALTER TABLE public.archived_guide_variants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS variant_read ON public.archived_guide_variants;
CREATE POLICY variant_read ON public.archived_guide_variants FOR SELECT USING (true);
REVOKE ALL ON public.archived_guide_variants FROM PUBLIC;
DO $$
DECLARE reader text;
BEGIN
    FOREACH reader IN ARRAY ARRAY['anon','authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=reader) THEN
            EXECUTE format('REVOKE ALL ON public.archived_guide_variants FROM %I',reader);
            EXECUTE format('GRANT SELECT ON public.archived_guide_variants TO %I',reader);
        END IF;
    END LOOP;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='syndicate_api') THEN
        GRANT SELECT,INSERT,DELETE ON public.archived_guide_variants TO syndicate_api;
        DROP POLICY IF EXISTS variant_admin ON public.archived_guide_variants;
        CREATE POLICY variant_admin ON public.archived_guide_variants TO syndicate_api USING (true) WITH CHECK (true);
    END IF;
END $$;
NOTIFY pgrst,'reload schema';
