-- The language a learner learns from: lesson and flashcard meanings, and
-- Iris's explanations, are in it. English or Spanish for now.
--
-- It's a preference: when it's the language being learned (learning English
-- from English), the other one is used instead (baseLanguageFor in
-- src/config/languages.js), and the preference comes back on its own when
-- the learner switches language again.
--
-- Until now the rule was fixed: English, or Spanish for learners of English.
-- Learners of English are most likely Spanish speakers, so they keep Spanish
-- if they switch to another language; everyone else keeps English.
ALTER TABLE users ADD COLUMN base_language ENUM('en', 'es') NOT NULL DEFAULT 'en';

UPDATE users SET base_language = 'es' WHERE target_language = 'en';
