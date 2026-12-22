import { useId } from "react";
import { BASE_LANGUAGES } from "../lib/languages";
import { useI18n } from "../i18n/i18n-context";
import "./BaseLanguagePicker.css";

// "I speak: English / Español", the language lesson and flashcard meanings
// are in. Native radio buttons, so arrow keys move between the two.
//
// `learning`: the language being learned, when there is one. It can't be the
// base too, so that option is disabled and `value` should be the base in
// effect (baseLanguageFor), with a note saying why.
function BaseLanguagePicker({ value, onChange, learning, label, className = "" }) {
  const name = useId();
  const { t, languageName } = useI18n();
  const locked = BASE_LANGUAGES.some((l) => l.code === learning);

  return (
    <fieldset className={`base-picker ${className}`}>
      <legend className="base-picker-label">{label ?? t("base.label")}</legend>
      <div className="base-picker-options">
        {BASE_LANGUAGES.map((option) => (
          <label
            key={option.code}
            className={`base-picker-option ${value === option.code ? "active" : ""}`}
            lang={option.code}
          >
            <input
              type="radio"
              name={name}
              value={option.code}
              checked={value === option.code}
              disabled={option.code === learning}
              onChange={() => onChange(option.code)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {locked && (
        <p className="base-picker-note">
          {t("base.note", { base: languageName(value), learning: languageName(learning) })}
        </p>
      )}
    </fieldset>
  );
}

export default BaseLanguagePicker;
