import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLanguage } from "../context/language-context";
import { useCountUp } from "../hooks/useCountUp";
import api from "../services/api";
import { checkTyped } from "../lib/exercises";
import { capitalize } from "../lib/words";
import { canSpeakLanguage, speak, voicesLoaded } from "../lib/speech";
import { shuffle } from "../lib/utils";
import { useI18n } from "../i18n/i18n-context";
import Loader from "../components/Loader";
import { Icon } from "../components/Icon";
import { StreakFlame } from "../components/StreakFlame";
import { StreakCelebration } from "../components/StreakCelebration";
import { BadgeToast } from "../components/Badge";
import { SpeakButton } from "../components/SpeakButton";
import { useCanSpeak } from "../hooks/useCanSpeak";
import "./Lesson.css";

function MatchExercise({ pairs, language, baseLanguage, onDone }) {
  const [right] = useState(() => shuffle(pairs));
  const [selected, setSelected] = useState(null);
  const [matched, setMatched] = useState([]);
  const [wrong, setWrong] = useState(null);
  const mistakes = useRef(0);
  // Every try, [left term, term of the meaning picked]: the server grades them.
  const tries = useRef([]);

  const tryMatch = (leftTerm, rightTerm) => {
    setSelected(null);
    tries.current.push([leftTerm, rightTerm]);
    if (leftTerm === rightTerm) {
      const next = [...matched, leftTerm];
      setMatched(next);
      speak(leftTerm, language);
      if (next.length === pairs.length) onDone(mistakes.current, tries.current);
    } else {
      mistakes.current += 1;
      setWrong([leftTerm, rightTerm]);
      setTimeout(() => setWrong(null), 600);
    }
  };

  const select = (side, term) => {
    if (matched.includes(term)) return;
    if (!selected || selected.side === side) {
      setSelected({ side, term });
      return;
    }
    const leftTerm = side === "left" ? term : selected.term;
    const rightTerm = side === "right" ? term : selected.term;
    tryMatch(leftTerm, rightTerm);
  };

  const stateOf = (side, term) => {
    if (matched.includes(term)) return "matched";
    if (wrong && wrong[side === "left" ? 0 : 1] === term) return "wrong";
    if (selected?.side === side && selected.term === term) return "selected";
    return "";
  };

  return (
    <div className="match-grid" style={{ "--rows": pairs.length }}>
      <div className="match-col">
        {pairs.map((p) => (
          <button
            key={p.term}
            className={`option match-item ${stateOf("left", p.term)}`}
            onClick={() => select("left", p.term)}
            disabled={matched.includes(p.term)}
          >
            {capitalize(p.term)}
            {p.hint && <small>{capitalize(p.hint)}</small>}
          </button>
        ))}
      </div>
      <div className="match-col">
        {right.map((p) => (
          <button
            key={p.term}
            className={`option match-item ${stateOf("right", p.term)}`}
            onClick={() => select("right", p.term)}
            disabled={matched.includes(p.term)}
            lang={baseLanguage}
          >
            {capitalize(p.meaning)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Results({ lesson, result, saving, saveError, onRetrySave, accuracy }) {
  const navigate = useNavigate();
  const shownAccuracy = useCountUp(accuracy);
  const shownXp = useCountUp(result?.xp ?? 0);
  const { t } = useI18n();

  if (saving) return <Loader label={t("lesson.saving")} fullscreen />;

  return (
    <div className="lesson-results">
      <div className="results-trophy-wrap">
        <div className="icon-tile icon-tile-xl results-trophy">
          <Icon name={lesson.type === "checkpoint" ? "trophy" : "sparkles"} size={44} />
        </div>
        {/* A perfect score bursts a ring of sparkles around the trophy. */}
        {result && accuracy === 100 &&
          [0, 1, 2, 3, 4, 5].map((n) => (
            <Icon
              key={n}
              name="sparkles"
              size={20}
              className="results-sparkle"
              style={{ "--angle": `${n * 60}deg`, "--n": n }}
            />
          ))}
      </div>
      <h1>{lesson.type === "checkpoint" ? t("lesson.checkpointPassed") : t("lesson.complete")}</h1>
      {result?.levelCompleted && (
        <p className="alert alert-success">{t("lesson.levelFinished", { level: lesson.level })}</p>
      )}

      {result && (
        <div
          className="results-stars"
          role="img"
          aria-label={t("lesson.stars", { stars: result.stars })}
        >
          {[1, 2, 3].map((n) => (
            <Icon
              key={n}
              name="star"
              size={44}
              filled
              className={n <= result.stars ? "on" : ""}
              style={{ animationDelay: `${n * 0.15}s` }}
            />
          ))}
        </div>
      )}

      <StreakCelebration days={result?.newStreak} />

      <div className="results-stats">
        <div className="card">
          <span className="results-value">{shownAccuracy}%</span>
          <span>{t("lesson.accuracy")}</span>
        </div>
        <div className="card">
          <span className="results-value">+{shownXp}</span>
          <span>{t("lesson.xpEarned")}</span>
        </div>
      </div>

      {saveError && (
        <p className="alert alert-error">
          {saveError}{" "}
          <button className="btn btn-sm btn-secondary" onClick={onRetrySave}>
            {t("common.retry")}
          </button>
        </p>
      )}

      <div className="results-actions">
        {result?.nextLessonId && (
          <button
            className="btn btn-primary btn-block"
            onClick={() => navigate(`/learn/${result.nextLessonId}`, { replace: true })}
            autoFocus
          >
            {t("lesson.next")} <Icon name="arrow-right" size={18} />
          </button>
        )}
        {/* After a first completion the path animates the unlock (Learn.jsx). */}
        <Link
          to="/learn"
          state={result?.firstCompletion ? { justCompleted: lesson.id } : undefined}
          className="btn btn-secondary btn-block"
        >
          {t("lesson.backToPath")}
        </Link>
        <Link to={`/iris?lesson=${lesson.id}`} className="btn btn-ghost btn-block">
          <Icon name="sparkles" size={18} /> {t("lesson.askIris")}
        </Link>
      </div>
    </div>
  );
}

// The most the server accepts in one answer (lessonCompleteValidators); over
// it the whole lesson is refused. Cutting never changes the grade: a text that
// long is wrong, and so is a match with that many tries.
const MAX_TEXT = 255;
const MAX_TRIES = 40;

function LessonRunner({ lesson }) {
  const navigate = useNavigate();
  const { t, errorText, languageName } = useI18n();
  const languageLabel = languageName(lesson.language, { inSentence: true });

  // Built by the server, which grades the answers sent at the end.
  const { exercises } = lesson;
  const [queue, setQueue] = useState(exercises);
  const [position, setPosition] = useState(0);
  const [mistakes, setMistakes] = useState(() => new Set());
  const [solved, setSolved] = useState(0);
  const [selected, setSelected] = useState(null);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [combo, setCombo] = useState(0); // right answers in a row
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null); // the failed request
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);
  // The first answer to each exercise, by id: what was picked or typed, or
  // the match tries. Retries at the end don't change it.
  const answers = useRef([]);

  const exercise = queue[position];
  const total = exercises.length;
  const canHear = useCanSpeak(lesson.language);
  const accuracy = Math.round(((total - mistakes.size) / total) * 100);

  // Listening exercises play the audio as soon as they appear.
  useEffect(() => {
    if (exercise?.type === "listen" || exercise?.dictation)
      speak(exercise.card.term, lesson.language);
    if (exercise?.type === "type") inputRef.current?.focus();
  }, [exercise, position, lesson.language]);

  const saveResult = useCallback(async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await api.post(`/learn/lessons/${lesson.id}/complete`, {
        language: lesson.language,
        attemptId: lesson.attemptId,
        answers: answers.current,
      });
      setResult(res.data);
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }, [lesson.id, lesson.language, lesson.attemptId]);

  const keepAnswer = (answer) => {
    if (answers.current[exercise.id] !== undefined) return;
    answers.current[exercise.id] = answer.slice(0, Array.isArray(answer) ? MAX_TRIES : MAX_TEXT);
  };

  const registerAnswer = (correct) => {
    const nextCombo = correct ? combo + 1 : 0;
    setCombo(nextCombo);
    setFeedback({ correct, combo: nextCombo });
    if (correct) {
      setSolved((n) => n + 1);
      if (exercise.card) speak(exercise.card.term, lesson.language);
    } else if (exercise.type !== "match") {
      setMistakes((prev) => new Set(prev).add(exercise.id));
      setQueue((q) => [...q, exercise]); // try it again at the end
    }
  };

  const check = () => {
    if (feedback || !exercise) return;
    if (exercise.type === "type") {
      if (!typed.trim()) return;
      keepAnswer(typed);
      registerAnswer(
        checkTyped(typed, exercise.answer, lesson.language, exercise.synonyms).correct,
      );
    } else if (selected !== null) {
      keepAnswer(selected);
      registerAnswer(selected === exercise.answer);
    }
  };

  const handleMatchDone = (count, tries) => {
    keepAnswer(tries);
    const perfect = count === 0;
    if (!perfect) setMistakes((prev) => new Set(prev).add(exercise.id));
    setSolved((n) => n + 1);
    const nextCombo = perfect ? combo + 1 : 0;
    setCombo(nextCombo);
    setFeedback({
      correct: true,
      mismatches: count,
      combo: nextCombo,
    });
  };

  const next = () => {
    if (position + 1 < queue.length) {
      setPosition((p) => p + 1);
      setSelected(null);
      setTyped("");
      setFeedback(null);
    } else {
      setFinished(true);
      saveResult();
    }
  };

  // Keyboard: 1–4 pick an option, Enter checks / continues. On a focused
  // button Enter presses it, as anywhere else, except on the option already
  // picked: there it checks.
  useEffect(() => {
    if (finished) return;
    const onKey = (e) => {
      if (e.key === "Enter") {
        const button = e.target.closest?.("button");
        const picked = exercise?.options && button?.matches(".option.selected");
        if (button && !button.disabled && !picked) return;
        e.preventDefault();
        if (feedback) next();
        else check();
        return;
      }
      if (feedback || !exercise?.options || e.target.tagName === "INPUT") return;
      const index = Number(e.key) - 1;
      if (index >= 0 && index < exercise.options.length) setSelected(exercise.options[index]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const exit = () => {
    if (solved === 0 || window.confirm(t("lesson.leave"))) {
      navigate("/learn");
    }
  };

  if (finished) {
    return (
      <div className="lesson-screen">
        <BadgeToast badges={result?.newBadges} />
        <Results
          lesson={lesson}
          result={result}
          saving={saving}
          saveError={saveError && errorText(saveError, t("lesson.saveError"))}
          onRetrySave={saveResult}
          accuracy={result?.score ?? accuracy}
        />
      </div>
    );
  }

  const prompts = {
    choice: t("lesson.promptChoice"),
    reverse: t("lesson.promptReverse", { language: languageLabel }),
    listen: t("lesson.promptListen"),
    type: exercise.dictation
      ? t("lesson.promptDictation")
      : t("lesson.promptType", { language: languageLabel }),
    match: t("lesson.promptMatch"),
  };

  return (
    <div className="lesson-screen">
      <header className="lesson-topbar">
        <button className="icon-btn" onClick={exit} aria-label={t("lesson.exit")}>
          <Icon name="close" />
        </button>
        <div
          className="progress lesson-progress"
          role="progressbar"
          aria-label={t("lesson.progress")}
          aria-valuenow={solved}
          aria-valuemin={0}
          aria-valuemax={total}
        >
          <div className="progress-fill" style={{ width: `${(solved / total) * 100}%` }} />
        </div>
        <span className="lesson-count">
          {solved}/{total}
        </span>
      </header>

      <main className="lesson-body" key={`${exercise.id}-${position}`}>
        <p className="lesson-unit">
          <Icon name={lesson.unitIcon} size={16} className="lesson-unit-icon" />
          {lesson.level} · {lesson.title}
          {position >= total && <span className="badge retry-badge">{t("lesson.review")}</span>}
        </p>
        <h2 className="lesson-prompt">{prompts[exercise.type]}</h2>

        {exercise.type === "choice" && (
          <div className="prompt-card">
            <SpeakButton text={exercise.card.term} language={lesson.language} className="speak-btn" size={22} />
            <span className="prompt-text">{capitalize(exercise.card.term)}</span>
            {exercise.card.hint && (
              <span className="prompt-hint">{capitalize(exercise.card.hint)}</span>
            )}
          </div>
        )}
        {(exercise.type === "reverse" || (exercise.type === "type" && !exercise.dictation)) && (
          <div className="prompt-card">
            <span className="prompt-text" lang={lesson.baseLanguage}>
              “{capitalize(exercise.card.meaning)}”
            </span>
          </div>
        )}
        {(exercise.type === "listen" || exercise.dictation) && (
          <div className="prompt-card listen-card">
            <SpeakButton
              text={exercise.card.term}
              language={lesson.language}
              className="speak-btn large"
              size={44}
              label={t("speak.listen")}
            />
            {/* The voice went missing after the lesson started: show the word,
                or its meaning when the word is what has to be written. */}
            {!canHear && (
              <span className="prompt-text">
                {capitalize(exercise.dictation ? exercise.card.meaning : exercise.card.term)}
              </span>
            )}
          </div>
        )}

        {exercise.options && (
          <div
            className={`options ${feedback ? (feedback.correct ? "answered-right" : "answered-wrong") : ""}`}
          >
            {exercise.options.map((option, i) => {
              let state = selected === option ? "selected" : "";
              if (feedback && option === exercise.answer) state = "correct";
              else if (feedback && selected === option) state = "wrong";
              return (
                <button
                  key={option}
                  className={`option ${state}`}
                  onClick={() => !feedback && setSelected(option)}
                  disabled={Boolean(feedback)}
                  lang={exercise.type === "choice" ? lesson.baseLanguage : lesson.language}
                >
                  <kbd>{i + 1}</kbd>
                  <span>{capitalize(option)}</span>
                </button>
              );
            })}
          </div>
        )}

        {exercise.type === "type" && (
          <input
            ref={inputRef}
            className="input type-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t("lesson.typeIn", { language: languageLabel })}
            disabled={Boolean(feedback)}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            enterKeyHint="done"
            aria-label={prompts.type}
            spellCheck={false}
            lang={lesson.language}
          />
        )}

        {exercise.type === "match" && (
          <MatchExercise
            pairs={exercise.pairs}
            language={lesson.language}
            baseLanguage={lesson.baseLanguage}
            onDone={handleMatchDone}
          />
        )}
      </main>

      <footer className={`lesson-footer ${feedback ? (feedback.correct ? "correct" : "wrong") : ""}`}>
        <div className="lesson-footer-inner">
          <div className="feedback-text" role="status" aria-live="polite">
            {feedback && (
              <>
                <strong className="feedback-title">
                  <Icon
                    name={feedback.correct ? "check" : "close"}
                    size={22}
                    className={feedback.correct ? "icon-draw" : ""}
                  />
                  {feedback.correct ? t("lesson.correct") : t("lesson.notQuite")}
                </strong>
                {feedback.correct && feedback.combo >= 5 && feedback.combo % 5 === 0 && (
                  <span className="combo">
                    <StreakFlame size={16} />
                    {t("lesson.inARow", { count: feedback.combo })}
                  </span>
                )}
                {!feedback.correct && exercise.card && (
                  <span>
                    {t("lesson.answer", { answer: capitalize(exercise.answer) })}
                    {exercise.card.hint && exercise.answer === exercise.card.term
                      ? ` (${capitalize(exercise.card.hint)})`
                      : ""}
                  </span>
                )}
                {feedback.correct && exercise.type === "type" && (
                  <span>
                    {capitalize(exercise.answer)}
                    {exercise.dictation && ` · ${capitalize(exercise.card.meaning)}`}
                  </span>
                )}
                {feedback.mismatches > 0 && (
                  <span>{t("lesson.mismatches", { count: feedback.mismatches })}</span>
                )}
              </>
            )}
          </div>
          {feedback ? (
            <button className={`btn ${feedback.correct ? "btn-success" : "btn-error"} footer-btn`} onClick={next}>
              {t("lesson.continue")}
            </button>
          ) : (
            exercise.type !== "match" && (
              <button
                className="btn btn-primary footer-btn"
                onClick={check}
                disabled={exercise.type === "type" ? !typed.trim() : selected === null}
              >
                {t("lesson.check")}
              </button>
            )
          )}
        </div>
      </footer>
    </div>
  );
}

// Opening a lesson starts an attempt: the server builds the exercises and
// keeps them to grade the answers. A POST, since each visit creates one.
function useLessonAttempt(lessonId, language) {
  const key = `${lessonId}-${language}`;
  const { t, errorText } = useI18n();
  const [state, setState] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    // Without a voice for the language, the server swaps listening exercises
    // for reverse ones.
    voicesLoaded
      .then(() =>
        api.post(`/learn/lessons/${lessonId}/attempts`, {
          language,
          canSpeak: canSpeakLanguage(language),
        }),
      )
      .then(
        (res) => !cancelled && setState({ key, data: res.data, error: null }),
        (err) => !cancelled && setState({ key, data: null, error: err }),
      );
    return () => {
      cancelled = true;
    };
  }, [key, lessonId, language]);

  const loading = state.key !== key;
  // The error is translated here, so changing the language doesn't start a new attempt.
  const error = !loading && state.error ? errorText(state.error, t("lesson.loadError")) : null;
  return { data: loading ? null : state.data, error, loading };
}

function Lesson() {
  const { lessonId } = useParams();
  const { targetLanguage } = useLanguage();
  const { data, loading, error } = useLessonAttempt(lessonId, targetLanguage);
  const { t } = useI18n();

  if (loading) return <Loader label={t("lesson.preparing")} fullscreen />;
  if (error) {
    return (
      <div className="lesson-screen lesson-error">
        <p className="empty-state">
          <span className="icon-tile icon-tile-lg empty-icon">
            <Icon name="lock" size={26} />
          </span>
          {error}
        </p>
        <Link to="/learn" className="btn btn-primary">
          {t("lesson.backToPath")}
        </Link>
      </div>
    );
  }
  return <LessonRunner key={data.attemptId} lesson={data} />;
}

export default Lesson;
