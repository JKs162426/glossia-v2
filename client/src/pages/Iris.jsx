import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../services/api";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { capitalize } from "../lib/words";
import { useI18n } from "../i18n/i18n-context";
import Loader from "../components/Loader";
import { Icon } from "../components/Icon";
import { SpeakButton } from "../components/SpeakButton";
import "./Iris.css";

// Same limit as the server (IRIS_MESSAGE_MAX in validators.js).
const MAX_LENGTH = 500;
// Gemini can take a while; the server gives up after 20 s.
const SEND_TIMEOUT = 30_000;
// What the learner can ask with one tap: about the lesson they came from (or
// finished last), or general questions before their first lesson. In the
// interface language: Iris answers in the learner's "I speak" language anyway.
function suggestionsFor(lesson, t, language) {
  const [first, second = first] = lesson?.words ?? [];
  const asks = first
    ? [
        t("iris.explain", { term: first.term }),
        t("iris.useInSentence", { term: second.term }),
        t("iris.realConversation", { term: first.term }),
      ]
    : [t("iris.sayHello", { language }), t("iris.usefulPhrases", { language })];
  return [
    ...asks.map((text) => ({ text, send: true })),
    { text: t("iris.correctPrefix"), send: false },
  ];
}

function Iris() {
  const { targetLanguage } = useLanguage();
  const [params] = useSearchParams();
  const lessonId = params.get("lesson");
  const query = new URLSearchParams({ language: targetLanguage });
  if (lessonId) query.set("lesson", lessonId);
  const { data, loading, error } = useApi(`/iris?${query}`);

  return (
    <div className="page iris">
      {loading && <Loader />}
      {error && <p className="alert alert-error">{error}</p>}
      {data && !data.available && <IrisUnavailable />}
      {data?.available && (
        // A new conversation for each language.
        <IrisChat
          key={targetLanguage}
          language={targetLanguage}
          lessonId={lessonId}
          initial={data}
        />
      )}
    </div>
  );
}

function IrisChat({ language, lessonId, initial }) {
  const { t, errorText, languageName } = useI18n();
  const languageLabel = languageName(language, { inSentence: true });
  const [messages, setMessages] = useState(initial.messages);
  const [remaining, setRemaining] = useState(initial.remaining);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const pendingCount = useRef(0);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, sending]);

  const send = async (message) => {
    const trimmed = message.trim();
    if (!trimmed || sending) return;
    setSendError("");
    setSending(true);
    setText("");
    pendingCount.current += 1;
    const question = {
      id: `pending-${pendingCount.current}`,
      role: "user",
      text: trimmed,
    };
    setMessages((list) => [...list, question]);
    try {
      const res = await api.post(
        "/iris/messages",
        { language, text: trimmed, lessonId: lessonId || undefined },
        { timeout: SEND_TIMEOUT },
      );
      setMessages((list) => [...list, res.data.message]);
      setRemaining(res.data.remaining);
    } catch (err) {
      // Not answered: the question goes back to the box to try again.
      setMessages((list) => list.filter((m) => m !== question));
      setText(trimmed);
      if (err.response?.data?.remaining === 0) setRemaining(0);
      setSendError(
        err.code === "ECONNABORTED" ? t("iris.tooSlow") : errorText(err, t("iris.unreachable")),
      );
    } finally {
      setSending(false);
    }
  };

  const pickSuggestion = (suggestion) => {
    if (suggestion.send) return send(suggestion.text);
    setText(suggestion.text);
    inputRef.current?.focus();
  };

  const clearChat = async () => {
    const previous = messages;
    setMessages([]);
    setSendError("");
    try {
      await api.delete(`/iris/messages?language=${language}`);
    } catch {
      setMessages(previous);
      setSendError(t("iris.clearError"));
    }
  };

  const onKeyDown = (event) => {
    // Enter sends; Shift+Enter starts a new line. Not while composing
    // Chinese or Japanese with an input method.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send(text);
    }
  };

  const outOfQuestions = remaining <= 0;
  const suggestions = suggestionsFor(initial.lesson, t, languageLabel);

  return (
    <section className="card iris-panel" aria-labelledby="iris-title">
      <header className="iris-header">
        <span className="iris-orb iris-orb-sm" aria-hidden="true">
          <Icon name="sparkles" size={22} />
        </span>
        <div className="iris-heading">
          <h1 id="iris-title">Iris</h1>
          <p>{t("iris.tutor", { language: languageLabel })}</p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={clearChat}
            disabled={sending}
          >
            <Icon name="trash" size={16} /> {t("iris.clear")}
          </button>
        )}
      </header>

      {initial.lesson && (
        <p className="iris-context">
          <Icon name="book" size={14} /> {t("iris.aboutLesson", { title: initial.lesson.title })}
        </p>
      )}

      <div className="iris-log" role="log" aria-live="polite" aria-label={t("iris.log")}>
        {messages.length === 0 && (
          <div className="iris-bubble iris-bubble-model">
            {t("iris.hello", { language: languageLabel })}
          </div>
        )}
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className="iris-bubble iris-bubble-user">
              {message.text}
            </div>
          ) : (
            <IrisAnswer key={message.id} message={message} language={language} />
          ),
        )}
        {sending && (
          <div className="iris-bubble iris-bubble-model iris-typing" role="status">
            <span className="sr-only">{t("iris.writing")}</span>
            <span className="iris-dot" aria-hidden="true" />
            <span className="iris-dot" aria-hidden="true" />
            <span className="iris-dot" aria-hidden="true" />
          </div>
        )}
        <div ref={endRef} className="iris-log-end" />
      </div>

      {/* Stays at the bottom of the screen in a long conversation. */}
      <div className="iris-composer">
        {!sending && !outOfQuestions && (
          <div className="iris-suggestions" role="group" aria-label={t("iris.suggestions")}>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.text}
                type="button"
                className="chip"
                onClick={() => pickSuggestion(suggestion)}
              >
                {suggestion.send ? suggestion.text : `${suggestion.text}…`}
              </button>
            ))}
          </div>
        )}

        {sendError && <p className="alert alert-error iris-alert">{sendError}</p>}

        <form
          className="iris-form"
          onSubmit={(event) => {
            event.preventDefault();
            send(text);
          }}
        >
          <label htmlFor="iris-input" className="sr-only">
            {t("iris.messageLabel")}
          </label>
          <textarea
            id="iris-input"
            ref={inputRef}
            className="input iris-input"
            rows={2}
            maxLength={MAX_LENGTH}
            placeholder={
              outOfQuestions
                ? t("iris.comeBack")
                : t("iris.askAnything", { language: languageLabel })
            }
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={onKeyDown}
            disabled={outOfQuestions}
          />
          <button
            type="submit"
            className="btn btn-primary iris-send"
            disabled={sending || outOfQuestions || !text.trim()}
            aria-label={t("iris.send")}
          >
            <Icon name="send" size={20} />
          </button>
        </form>
      </div>

      <p className="iris-footnote">
        {remaining <= 10 && (
          <span className="iris-remaining">{t("iris.remaining", { count: remaining })}</span>
        )}
        {t("iris.disclaimer")}
      </p>
    </section>
  );
}

// An answer, with the word Iris suggests: to hear it and save it.
function IrisAnswer({ message, language }) {
  const { word } = message;
  const { t } = useI18n();
  const [saved, setSaved] = useState("idle"); // idle | saving | saved | error

  const save = async () => {
    setSaved("saving");
    try {
      await api.post("/favorites", {
        word: word.term,
        translation: word.meaning,
        language,
      });
      setSaved("saved");
    } catch (err) {
      // 409: it was already a favorite, which is what the learner wants.
      setSaved(err.response?.status === 409 ? "saved" : "error");
    }
  };

  return (
    <div className="iris-bubble iris-bubble-model">
      <p className="iris-text">{message.text}</p>
      {word && (
        <div className="iris-word">
          <span className="iris-word-text">
            <strong lang={language}>{capitalize(word.term)}</strong> · {capitalize(word.meaning)}
          </span>
          <SpeakButton text={word.term} language={language} className="icon-btn" size={18} />
          {saved === "saved" ? (
            <Link to="/favorites" className="btn btn-sm btn-secondary iris-saved">
              <Icon name="check" size={16} /> {t("iris.saved")}
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={save}
              disabled={saved === "saving"}
            >
              <Icon name="star" size={16} /> {t("iris.save", { word: capitalize(word.term) })}
            </button>
          )}
          {saved === "error" && (
            <span className="iris-word-error" role="alert">
              {t("iris.saveError")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// Before a Gemini key is set up on the server.
function IrisUnavailable() {
  const { t, rich } = useI18n();
  return (
    <section className="card iris-card page-narrow" aria-labelledby="iris-title">
      <span className="iris-orb" aria-hidden="true">
        <Icon name="sparkles" size={40} />
      </span>
      <span className="badge iris-badge">{t("iris.comingSoon")}</span>
      <h1 id="iris-title" className="iris-title">
        {rich("iris.meet", { iris: <span className="gradient-text">Iris</span> })}
      </h1>
      <p className="iris-lead">{t("iris.notYet")}</p>
      <div className="iris-actions">
        <Link to="/learn" className="btn btn-primary">
          {t("home.continue")} <Icon name="arrow-right" size={18} />
        </Link>
        <Link to="/flashcards" className="btn btn-secondary">
          {t("home.practiceFlashcards")}
        </Link>
      </div>
    </section>
  );
}

export default Iris;
