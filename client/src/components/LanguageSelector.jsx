import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/language-context";
import { LANGUAGES, getLanguage } from "../lib/languages";
import { Icon, LanguageMark } from "./Icon";
import { useI18n } from "../i18n/i18n-context";
import "./LanguageSelector.css";

function LanguageSelector() {
  const { targetLanguage, changeLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const { t, languageName } = useI18n();
  const current = getLanguage(targetLanguage);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onClick = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const handleSelect = (code) => {
    if (code !== targetLanguage) changeLanguage(code);
    setOpen(false);
  };

  return (
    <div className="lang-selector" ref={rootRef}>
      <button
        className="lang-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        // Starts with the visible text ("Es Spanish"; on phones only "Es"),
        // so voice control users can say what they see.
        aria-label={t("language.change", { mark: current.mark, name: languageName(current.code) })}
      >
        {/* The space keeps "Es" and "Spanish" two words for assistive tech
            (on screen, the gap between them comes from CSS). */}
        <LanguageMark code={current.code} />{" "}
        <span className="lang-trigger-label">{languageName(current.code)}</span>
        <Icon name="chevron-down" size={16} className="lang-arrow" />
      </button>

      {open && (
        <ul className="lang-dropdown" role="listbox" aria-label={t("language.toLearn")}>
          {LANGUAGES.map((lang) => (
            <li key={lang.code}>
              <button
                role="option"
                aria-selected={lang.code === targetLanguage}
                className={`lang-option ${lang.code === targetLanguage ? "active" : ""}`}
                onClick={() => handleSelect(lang.code)}
              >
                <LanguageMark code={lang.code} size="sm" />
                <span>{languageName(lang.code)}</span>
                {lang.code === targetLanguage && (
                  <Icon name="check" size={16} className="lang-check" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default LanguageSelector;
