-- psql. Run against an isolated copy first. zoya-transfer.csv has no header.
-- Two columns: destination table name and one normalized JSON object in CSV quoting.
-- Omit -v apply=true for a rollback-only rehearsal. Never replace existing rows.
\set ON_ERROR_STOP on
BEGIN;
CREATE TEMP TABLE zoya_transfer (
  section text NOT NULL CHECK(section in ('members','chats','documents','stats','points')),
  payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object')
) ON COMMIT DROP;
\copy zoya_transfer(section,payload) from 'zoya-transfer.csv' with (format csv, encoding 'UTF8')
LOCK TABLE zoya.members,zoya.chats,zoya.documents,zoya.stats,zoya.points IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO zoya.members SELECT (jsonb_populate_record(null::zoya.members,payload)).* FROM zoya_transfer WHERE section='members';
INSERT INTO zoya.chats SELECT (jsonb_populate_record(null::zoya.chats,payload)).* FROM zoya_transfer WHERE section='chats';
INSERT INTO zoya.documents(alliance,kind,owner_id,body)
  SELECT payload->>'alliance',payload->>'kind',payload->>'owner_id',payload->'body' FROM zoya_transfer WHERE section='documents';
INSERT INTO zoya.stats SELECT (jsonb_populate_record(null::zoya.stats,payload)).* FROM zoya_transfer WHERE section='stats';
INSERT INTO zoya.points SELECT (jsonb_populate_record(null::zoya.points,payload)).* FROM zoya_transfer WHERE section='points';
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM zoya_transfer) OR EXISTS (
    SELECT FROM zoya.documents d WHERE
      d.kind NOT IN ('profile','loadouts','game-link','season','rating','hidden','weekly','jurisdiction','delivery','binding','roster')
      OR jsonb_typeof(d.body) IS DISTINCT FROM 'object'
      OR (d.kind IN ('profile','loadouts','game-link') AND NOT EXISTS (
        SELECT FROM zoya.members m WHERE m.alliance=d.alliance AND m.player=d.owner_id))
      OR (d.kind IN ('rating','weekly','jurisdiction') AND NOT EXISTS (
        SELECT FROM zoya.chats c WHERE c.alliance=d.alliance AND c.chat=d.owner_id))
      OR (d.kind='loadouts' AND (jsonb_typeof(d.body->'units') IS DISTINCT FROM 'array' OR jsonb_array_length(d.body->'units')>36))
      OR (d.kind='profile' AND (jsonb_typeof(d.body->'shareRoster') IS DISTINCT FROM 'boolean' OR jsonb_typeof(d.body->'shareAlliance') IS DISTINCT FROM 'boolean'))
  ) OR EXISTS (
    SELECT FROM zoya.points p WHERE NOT EXISTS (SELECT FROM zoya.members m WHERE m.alliance=p.alliance AND m.uid=p.uid)
      OR NOT EXISTS (SELECT FROM zoya.chats c WHERE c.alliance=p.alliance AND c.chat=p.chat)
  ) THEN RAISE EXCEPTION 'Invalid transfer or missing scope'; END IF;
END $$;
SELECT section, count(*) FROM zoya_transfer GROUP BY section ORDER BY section;
\if :{?apply}
  \if :apply
    COMMIT;
  \else
    ROLLBACK;
  \endif
\else
  ROLLBACK;
\endif
