import { useEffect, useState } from "react";
import { useCanSpeak } from "../hooks/useCanSpeak";
import { speak } from "../lib/speech";
import { SpeakerIcon } from "./SpeakerIcon";
import { useI18n } from "../i18n/i18n-context";
import "./SpeakButton.css";

// A "listen" button that says `text` in `language`. When the device has no
// voice for the language it stays visible, dimmed, and says so when pressed
// instead of doing nothing. Not aria-disabled: pressing it still does that.
// `label`: the accessible name. Listening exercises pass "Listen", since
// "Listen to <word>" would give the answer away.
export function SpeakButton({ text, language, size = 20, className = "", label }) {
  const available = useCanSpeak(language);
  const { t, languageName } = useI18n();
  const [showNote, setShowNote] = useState(false);
  const note = t("speak.noVoice", { language: languageName(language, { inSentence: true }) });

  useEffect(() => {
    if (!showNote) return;
    const timer = setTimeout(() => setShowNote(false), 2500);
    return () => clearTimeout(timer);
  }, [showNote]);

  const onClick = (event) => {
    event.stopPropagation(); // e.g. a flashcard doesn't flip
    if (available) speak(text, language);
    else setShowNote(true);
  };

  return (
    <span className="speak-wrap">
      <button
        type="button"
        className={`${className} ${available ? "" : "speak-unavailable"}`}
        onClick={onClick}
        aria-label={available ? (label ?? t("speak.listenTo", { text })) : note}
        title={available ? t("speak.listen") : note}
      >
        <SpeakerIcon text={text} size={size} />
      </button>
      {showNote && (
        <span className="speak-note" role="status">
          {note}
        </span>
      )}
    </span>
  );
}
