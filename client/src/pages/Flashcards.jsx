import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { getAutoPlay, setAutoPlay, speak } from "../lib/speech";
import { shuffle } from "../lib/utils";
import { capitalize } from "../lib/words";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { SpeakButton } from "../components/SpeakButton";
import { StreakCelebration } from "../components/StreakCelebration";
import { BadgeToast } from "../components/Badge";
import { useCanSpeak } from "../hooks/useCanSpeak";
import { useI18n } from "../i18n/i18n-context";
import "./Flashcards.css";

// How the learner grades a card after flipping it. `quality` is SM-2's grade,
// which decides when the card comes back (server/src/services/spacedRepetition.js).
const GRADES = [
  { quality: 0, label: "cards.missed", icon: "close", className: "btn-error", keys: ["ArrowLeft", "1"], keyIcon: "arrow-left", keyLabel: "cards.keyLeft" },
  { quality: 3, label: "cards.hard", icon: "ring", className: "btn-warning", keys: ["ArrowDown", "2"], keyIcon: "arrow-down", keyLabel: "cards.keyDown" },
  { quality: 5, label: "cards.gotIt", icon: "check", className: "btn-success", keys: ["ArrowRight", "3"], keyIcon: "arrow-right", keyLabel: "cards.keyRight" },
];

// Which cards of a topic deck to practice, from each card's `status` for this
// learner: due for review today, never reviewed, or all of them. Labels (here
// and in GRADES) are dictionary keys.
const MODES = [
  { id: "due", label: "cards.modeDue", pick: (cards) => cards.filter((c) => c.status === "due") },
  { id: "new", label: "cards.modeNew", pick: (cards) => cards.filter((c) => c.status === "new") },
  { id: "all", label: "cards.modeAll", pick: (cards) => cards },
];

// Due cards first, then new ones; all of them once both are done.
const defaultMode = (cards) =>
  MODES.find((mode) => mode.id !== "all" && mode.pick(cards).length > 0)?.id ?? "all";

// Normalizes the deck sources to { id, term, meaning }:
// term = language being learned, meaning = the learner's base language.
// `session` is what the server needs to know which deck a session was.
const toDeck = (deckId, data, t) => {
  if (deckId === "favorites") {
    return {
      name: t("decks.favorites"),
      icon: "star",
      session: {},
      cards: data.map((f) => ({ id: f.id, term: f.word, meaning: f.translation })),
    };
  }
  if (deckId === "review") {
    return {
      name: t("decks.review"),
      icon: "repeat",
      session: { deck: "review" },
      cards: data.cards,
    };
  }
  return {
    name: data.category.name,
    icon: data.category.icon,
    session: { categoryId: data.category.id },
    cards: data.cards,
    modes: true,
  };
};

// `ordered` keeps the cards in the order given (new words in deck order, the
// review deck most urgent first) instead of shuffling them.
function DeckSession({ deck, language, ordered = false }) {
  const { baseLanguage } = useLanguage();
  const { t, languageName } = useI18n();
  const target = { code: language, label: languageName(language) };
  const base = { code: baseLanguage, label: languageName(baseLanguage) };
  const arrange = ordered ? (list) => list : shuffle;

  const [cards, setCards] = useState(() => arrange(deck.cards));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState([]);
  const [showTermFirst, setShowTermFirst] = useState(true);
  const [xp, setXp] = useState(null);
  const [newStreak, setNewStreak] = useState(null);
  const [newBadges, setNewBadges] = useState([]);
  // The card just answered, flying out left (missed) or right (known).
  const [leaving, setLeaving] = useState(null);
  const canHear = useCanSpeak(language);
  const [autoPlay, setAutoPlayState] = useState(getAutoPlay);

  const finished = index >= cards.length;
  const card = cards[index];
  const front = showTermFirst
    ? { text: capitalize(card?.term), lang: target }
    : { text: capitalize(card?.meaning), lang: base };
  const back = showTermFirst
    ? { text: capitalize(card?.meaning), lang: base }
    : { text: capitalize(card?.term), lang: target };

  // Turning a card over says its word in the language being learned.
  const flip = useCallback(() => {
    if (!flipped && autoPlay && canHear) speak(card.term, language);
    setFlipped(!flipped);
  }, [flipped, autoPlay, canHear, card, language]);

  const toggleAutoPlay = () => {
    setAutoPlay(!autoPlay);
    setAutoPlayState(!autoPlay);
  };

  const answer = useCallback(
    (quality) => {
      if (!flipped || finished) return;
      const nextResults = [...results, { ...card, quality }];
      setResults(nextResults);
      setLeaving({ id: index, card, known: quality > 0 });
      setFlipped(false);
      setIndex((i) => i + 1);

      if (nextResults.length === cards.length) {
        api
          .post("/flashcards/sessions", {
            language,
            ...deck.session,
            results: nextResults.map((r) => ({ word: r.term, quality: r.quality })),
          })
          .then((res) => {
            setXp(res.data.xp);
            setNewStreak(res.data.newStreak);
            setNewBadges(res.data.newBadges ?? []);
          })
          .catch(() => setXp(0));
      }
    },
    [flipped, finished, results, card, index, cards.length, language, deck.session],
  );

  const restart = (subset) => {
    setCards(arrange(subset));
    setIndex(0);
    setFlipped(false);
    setResults([]);
    setXp(null);
    setNewStreak(null);
    setNewBadges([]);
    setLeaving(null);
  };

  useEffect(() => {
    if (finished) return;
    const onKey = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flip();
        return;
      }
      const grade = GRADES.find((g) => g.keys.includes(e.key));
      if (grade) {
        e.preventDefault();
        answer(grade.quality);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, flip, answer]);

  if (finished) {
    const correct = results.filter((r) => r.quality > 0).length;
    const missed = results.filter((r) => r.quality === 0);
    const pct = Math.round((correct / results.length) * 100);

    return (
      <div className="card results-card">
        <BadgeToast badges={newBadges} />
        <span className="icon-tile icon-tile-xl results-emoji">
          <Icon name={pct === 100 ? "trophy" : pct >= 70 ? "sparkles" : "target"} size={44} />
        </span>
        <h2>{t("cards.complete")}</h2>
        <p className="score gradient-text">
          {correct} / {results.length}
        </p>
        <div className="progress score-bar">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        {xp !== null && xp > 0 && <p className="xp-earned">+{xp} XP</p>}
        <StreakCelebration days={newStreak} />
        <p className="review-note">
          {missed.length > 0 ? t("cards.missedBack") : t("cards.allBack")}
        </p>

        {missed.length > 0 && (
          <div className="missed">
            <h3>{t("cards.reviewThese")}</h3>
            <ul>
              {missed.map((m) => (
                <li key={m.id}>
                  <strong>{capitalize(m.term)}</strong>
                  <span>{capitalize(m.meaning)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="results-actions">
          {missed.length > 0 && (
            <button className="btn btn-primary" onClick={() => restart(missed)}>
              {t("cards.practiceMissed", { count: missed.length })}
            </button>
          )}
          <button
            className={`btn ${missed.length ? "btn-secondary" : "btn-primary"}`}
            onClick={() => restart(deck.cards)}
          >
            {t("cards.restart")}
          </button>
          <Link to="/flashcards" className="btn btn-secondary">
            {t("cards.otherDecks")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="deck-toolbar">
        <div className="progress deck-progress">
          <div
            className="progress-fill"
            style={{ width: `${(index / cards.length) * 100}%` }}
          />
        </div>
        <span className="deck-position">
          {index + 1} / {cards.length}
        </span>
        <button
          className="btn btn-sm btn-ghost"
          onClick={() => {
            setShowTermFirst((s) => !s);
            setFlipped(false);
          }}
          title={t("cards.switchTitle")}
        >
          <Icon name="swap" size={16} />
          <LanguageMark code={(showTermFirst ? target : base).code} size="sm" />
          <Icon name="arrow-right" size={14} />
          <LanguageMark code={(showTermFirst ? base : target).code} size="sm" />
          <span className="sr-only">
            {t("cards.showingFirst", { language: (showTermFirst ? target : base).label })}
          </span>
        </button>
        {canHear && (
          <button
            className="btn btn-sm btn-ghost"
            onClick={toggleAutoPlay}
            aria-pressed={autoPlay}
            title={autoPlay ? t("cards.autoOn") : t("cards.autoOff")}
          >
            <Icon name={autoPlay ? "speaker" : "speaker-off"} size={16} />
            <span className="sr-only">{t("cards.autoLabel")}</span>
          </button>
        )}
      </div>

      <div className="flashcard-stage">
        {leaving && (
          <div
            key={leaving.id}
            className={`flashcard-leaving ${leaving.known ? "known" : "missed"}`}
            onAnimationEnd={() => setLeaving(null)}
            aria-hidden="true"
          >
            <div className="flashcard-face flashcard-back">
              <span className="badge">{back.lang.label}</span>
              <h2 lang={back.lang.code}>{capitalize(showTermFirst ? leaving.card.meaning : leaving.card.term)}</h2>
            </div>
          </div>
        )}

        {/* key: a fresh element per card, so the flip-back animation can't
            briefly reveal the next card's answer */}
        <div
          key={index}
          className={`flashcard ${flipped ? "flipped" : ""}`}
          onClick={flip}
          role="button"
          tabIndex={0}
          aria-label={
            flipped
              ? t("cards.answer", { text: back.text })
              : t("cards.pressSpace", { text: front.text })
          }
        >
          <div className="flashcard-inner">
            <div className="flashcard-face flashcard-front">
              <span className="badge">{front.lang.label}</span>
              {/* lang: Japanese kanji are drawn with Japanese glyph shapes, not Chinese. */}
              <h2 lang={front.lang.code}>{front.text}</h2>
              <span className="card-hint">{t("cards.tapToReveal")}</span>
            </div>
            <div className="flashcard-face flashcard-back">
              <span className="badge">{back.lang.label}</span>
              <h2 lang={back.lang.code}>{back.text}</h2>
              <span className="card-hint">{t("cards.howWell")}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card-actions">
        <SpeakButton text={card.term} language={language} className="btn btn-secondary" />
        {GRADES.map((grade) => (
          <button
            key={grade.quality}
            className={`btn ${grade.className} grade-btn`}
            onClick={() => answer(grade.quality)}
            disabled={!flipped}
          >
            <Icon name={grade.icon} size={18} /> {t(grade.label)}{" "}
            <kbd>
              <Icon name={grade.keyIcon} size={12} label={t(grade.keyLabel)} />
            </kbd>
          </button>
        ))}
      </div>
    </>
  );
}

// A topic deck: pick due, new or all cards, then practice them.
function TopicDeck({ deck, language }) {
  const { t } = useI18n();
  const [mode, setMode] = useState(() => defaultMode(deck.cards));
  const current = MODES.find((m) => m.id === mode);
  const cards = current.pick(deck.cards);

  return (
    <>
      <div className="deck-modes" role="group" aria-label={t("cards.modes")}>
        {MODES.map((m) => {
          const count = m.pick(deck.cards).length;
          return (
            <button
              key={m.id}
              type="button"
              className={`chip ${m.id === mode ? "active" : ""}`}
              aria-pressed={m.id === mode}
              disabled={count === 0}
              onClick={() => setMode(m.id)}
            >
              {t(m.label)} <span className="chip-count">{count}</span>
            </button>
          );
        })}
      </div>
      <DeckSession
        key={mode}
        deck={{ ...deck, cards }}
        language={language}
        ordered={mode === "new"}
      />
    </>
  );
}

const pathFor = (deckId, language) =>
  deckId === "favorites"
    ? `/favorites?language=${language}`
    : deckId === "review"
      ? `/flashcards/due?language=${language}`
      : `/categories/${deckId}/deck?language=${language}`;

// `language`: the language's name, for the middle of a sentence.
const EMPTY = {
  favorites: (t, language) => ({
    text: t("cards.emptyFavorites", { language }),
    to: "/iris",
    action: t("favorites.askIris"),
  }),
  review: (t) => ({
    text: t("cards.emptyReview"),
    to: "/flashcards",
    action: t("cards.chooseDeck"),
  }),
  topic: (t) => ({
    text: t("cards.emptyTopic"),
    to: "/flashcards",
    action: t("cards.chooseAnother"),
  }),
};

// The server puts the meanings in the learner's base language, so changing it
// loads the deck again (a fresh page, as when the target language changes).
function Flashcards() {
  const { baseLanguage } = useLanguage();
  return <FlashcardsPage key={baseLanguage} />;
}

function FlashcardsPage() {
  const { deckId } = useParams();
  const { targetLanguage } = useLanguage();
  const { t, languageName } = useI18n();
  // Not cached: every deck carries the learner's own review schedule now.
  const { data, loading, error } = useApi(pathFor(deckId, targetLanguage));
  const deck = data && toDeck(deckId, data, t);
  const empty = (EMPTY[deckId] ?? EMPTY.topic)(
    t,
    languageName(targetLanguage, { inSentence: true }),
  );

  return (
    <div className="page page-narrow flashcards">
      <header className="page-header">
        <div>
          <Link to="/flashcards" className="back-link">
            <Icon name="arrow-left" size={14} /> {t("cards.allDecks")}
          </Link>
          <h1 className="deck-title">
            {deck && (
              <span className="icon-tile">
                <Icon name={deck.icon} size={22} />
              </span>
            )}
            {deck ? deck.name : t("decks.title")}
          </h1>
        </div>
      </header>

      {loading && <Loader label={t("cards.shuffling")} />}
      {error && <p className="alert alert-error">{error}</p>}

      {deck && deck.cards.length === 0 && (
        <div className="card empty-state">
          <span className="icon-tile icon-tile-lg empty-icon">
            <Icon name={deckId === "review" ? "repeat" : "cards"} size={26} />
          </span>
          <p>{empty.text}</p>
          <Link to={empty.to} className="btn btn-primary" style={{ marginTop: 16 }}>
            {empty.action}
          </Link>
        </div>
      )}

      {deck && deck.cards.length > 0 &&
        (deck.modes ? (
          <TopicDeck key={`${deckId}-${targetLanguage}`} deck={deck} language={targetLanguage} />
        ) : (
          <DeckSession
            key={`${deckId}-${targetLanguage}`}
            deck={deck}
            language={targetLanguage}
            ordered={deckId === "review"}
          />
        ))}
    </div>
  );
}

export default Flashcards;
