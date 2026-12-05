-- Badges a learner has earned. The badges themselves (name, description,
-- icon and the rule to earn each one) are defined in code, in
-- src/services/badgeService.js, like the learning path; this table only says
-- who earned which one, and when. One row per learner and badge.
CREATE TABLE IF NOT EXISTS user_badges (
  user_id INT NOT NULL,
  badge VARCHAR(32) NOT NULL,
  earned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge),
  CONSTRAINT fk_user_badges_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
