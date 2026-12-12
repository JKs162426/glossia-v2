-- Sign-ups waiting for their email to be confirmed. The account (a users row)
-- is only created when the emailed link is opened (signupModel.js), so every
-- row in users has a confirmed email: accounts from before this, and Google
-- accounts, need nothing new.
--
-- Each sign-up keeps its own password hash and link: opening a link creates
-- the account with the password chosen in that sign-up. Someone who signs up
-- with another person's email can't change the password of the sign-up that
-- person made, and nothing happens unless the link in that inbox is opened.
-- Only the SHA-256 of the token is kept, like password_resets.
CREATE TABLE IF NOT EXISTS pending_signups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pending_signups_token (token_hash),
  KEY idx_pending_signups_email (email),
  KEY idx_pending_signups_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
