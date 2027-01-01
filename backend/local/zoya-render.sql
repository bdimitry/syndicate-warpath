
-- Synthetic accounts on the dedicated Render test database only.
DO $$ BEGIN
  IF current_database() !~ '^zoya_test(_[a-z0-9]+)?$' OR current_user !~ '^zoya_test(_[a-z0-9]+)?$' THEN
    RAISE EXCEPTION 'Wrong test database';
  END IF;
END $$;
INSERT INTO zoya.members(uid,alliance,player,rank,active) VALUES
 ('90001','TEST','test-member','member',true),
 ('90002','TEST','test-r4','R4',true),
 ('90003','TEST','test-r5','R5',true),
 ('90004','OTHER','other-r4','R4',true),
 ('90005','TEST','revoked','R4',false) ON CONFLICT DO NOTHING;
INSERT INTO zoya.chats(chat,alliance,officers_only) VALUES
 ('-90001','TEST',false),('-90002','TEST',true),('-90004','OTHER',true) ON CONFLICT DO NOTHING;
