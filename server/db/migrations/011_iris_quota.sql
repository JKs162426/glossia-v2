-- Iris's quota is now reserved before each call to Gemini (irisQuotaModel.js):
-- iris_usage.messages counts calls made, not answers received, and the day
-- is the server's quota day (Pacific time, when Gemini's quota resets), not
-- the learner's: a learner can't change it by sending another time zone.

-- When the learner last asked, to space their questions (no bursts).
ALTER TABLE iris_usage ADD COLUMN last_request_at TIMESTAMP(3) NULL;

-- Calls to Gemini per day for the whole app, all learners together.
CREATE TABLE IF NOT EXISTS iris_project_usage (
  day DATE NOT NULL PRIMARY KEY,
  calls INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
