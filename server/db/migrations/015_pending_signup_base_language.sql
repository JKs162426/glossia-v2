-- The "I speak" choice made on the sign-up form, applied to the account when
-- the emailed link creates it (users.base_language, migration 014).
ALTER TABLE pending_signups ADD COLUMN base_language ENUM('en', 'es') NOT NULL DEFAULT 'en';
