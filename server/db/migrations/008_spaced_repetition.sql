-- Spaced repetition (SM-2): each word the learner reviews in flashcards gets
-- a schedule. next_review_date is in the learner's own calendar (req.today),
-- like activity_days. NULL means "not scheduled": words only seen in lessons.
ALTER TABLE flashcard_progress
  ADD COLUMN easiness DECIMAL(4,2) NOT NULL DEFAULT 2.50,
  ADD COLUMN interval_days INT NOT NULL DEFAULT 0,
  ADD COLUMN repetitions INT NOT NULL DEFAULT 0,
  ADD COLUMN next_review_date DATE NULL;
-- Its own ALTER: TiDB can't index a column added in the same statement.
ALTER TABLE flashcard_progress ADD KEY idx_progress_due (user_id, language, next_review_date);

-- Words already practiced on a flashcard (a deck card or a favorite) are due
-- the day after their last review, so current learners start with a queue.
UPDATE flashcard_progress p
SET p.interval_days = 1,
    p.next_review_date = DATE(COALESCE(p.last_reviewed, CURRENT_TIMESTAMP)) + INTERVAL 1 DAY
WHERE EXISTS (
    SELECT 1 FROM category_words w
    WHERE w.language = p.language AND w.translation = p.word
  )
  OR EXISTS (
    SELECT 1 FROM favorite_words f
    WHERE f.user_id = p.user_id AND f.language = p.language AND f.word = p.word
  );

-- Which deck a session was: a topic (category_id), the favorites or the
-- "due for review" deck. Before this, category_id NULL meant favorites.
ALTER TABLE flashcard_sessions
  ADD COLUMN deck ENUM('category', 'favorites', 'review') NOT NULL DEFAULT 'category';
UPDATE flashcard_sessions SET deck = 'favorites' WHERE category_id IS NULL;
