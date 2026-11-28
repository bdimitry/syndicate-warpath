CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE web_reader LOGIN PASSWORD 'local-read-only';
GRANT anon TO web_reader;
