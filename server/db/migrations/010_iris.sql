-- Iris, the AI tutor. One conversation per learner and language: the last
-- messages (IRIS_HISTORY in irisModel.js) are kept so Iris remembers the
-- conversation, and older ones are deleted. `word` is the word or phrase in
-- the target language Iris offers to save to the favorites ({term, meaning}).
CREATE TABLE IF NOT EXISTS iris_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  language VARCHAR(10) NOT NULL,
  role ENUM('user', 'model') NOT NULL,
  text TEXT NOT NULL,
  word JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_iris_messages_user (user_id, language, id),
  CONSTRAINT fk_iris_messages_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- How many questions each learner asked Iris on each day of their own
-- calendar (req.today, like activity_days): caps the use of the Gemini quota.
CREATE TABLE IF NOT EXISTS iris_usage (
  user_id INT NOT NULL,
  day DATE NOT NULL,
  messages INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day),
  CONSTRAINT fk_iris_usage_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
