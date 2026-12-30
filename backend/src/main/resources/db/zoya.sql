-- No PostgREST grants. All queries must be scoped by alliance.
CREATE SCHEMA IF NOT EXISTS zoya;
REVOKE ALL ON SCHEMA zoya FROM PUBLIC;
CREATE TABLE IF NOT EXISTS zoya.members (
  uid text PRIMARY KEY, alliance text NOT NULL, player text NOT NULL,
  rank text NOT NULL CHECK(rank IN ('member','R4','R5')), active boolean NOT NULL DEFAULT true,
  UNIQUE(alliance,player)
);
CREATE TABLE IF NOT EXISTS zoya.chats (
  chat text PRIMARY KEY, alliance text NOT NULL, active boolean NOT NULL DEFAULT true
);
ALTER TABLE zoya.chats ADD COLUMN IF NOT EXISTS officers_only boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS zoya.documents (
  alliance text NOT NULL, kind text NOT NULL, owner_id text NOT NULL,
  body jsonb, rev bigint NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(alliance,kind,owner_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS zoya_game_id ON zoya.documents(alliance,(body->>'gameId')) WHERE kind='game-link';
CREATE UNIQUE INDEX IF NOT EXISTS zoya_binding_game ON zoya.documents(alliance,(body->>'gameId')) WHERE kind='binding';
CREATE TABLE IF NOT EXISTS zoya.requests (
  alliance text NOT NULL, uid text NOT NULL, request_key text NOT NULL,
  fingerprint text NOT NULL, receipt jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(alliance,uid,request_key)
);
CREATE TABLE IF NOT EXISTS zoya.audit (
  seq bigserial PRIMARY KEY, alliance text NOT NULL, uid text NOT NULL,
  kind text NOT NULL, owner_id text NOT NULL, rev bigint NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS zoya.stats (
  alliance text NOT NULL, provider text NOT NULL, day date NOT NULL, player text NOT NULL,
  body jsonb NOT NULL, PRIMARY KEY(alliance,provider,day,player)
);
CREATE TABLE IF NOT EXISTS zoya.points (
  alliance text NOT NULL, chat text NOT NULL, uid text NOT NULL, day date NOT NULL,
  points int NOT NULL, last_at timestamptz NOT NULL, PRIMARY KEY(alliance,chat,uid,day)
);
REVOKE ALL ON ALL TABLES IN SCHEMA zoya FROM PUBLIC;
