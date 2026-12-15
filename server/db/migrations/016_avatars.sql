-- The preset avatar a learner picked on the Account page, by name (the list
-- is in src/config/avatars.js; the pictures are drawn by the client). NULL
-- shows their initial, as before.
ALTER TABLE users ADD COLUMN avatar VARCHAR(32) NULL DEFAULT NULL;
