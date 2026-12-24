import { useId } from "react";
import { AVATARS, getAvatar } from "../lib/avatars";
import { AvatarArt } from "./Avatar";
import { useI18n } from "../i18n/i18n-context";
import "./AvatarPicker.css";

// A grid of the preset avatars plus "Use my initial". Native radio buttons,
// so arrow keys move through them and Space picks one. `value` is the
// avatar's id, or null for the initial. An id that is no longer in the list
// counts as the initial, as UserAvatar shows it.
function AvatarPicker({ value, onChange, username }) {
  const name = useId();
  const { t } = useI18n();
  const options = [{ id: null }, ...AVATARS];
  const labelOf = (option) => t(option.id ? `avatar.${option.id}` : "avatar.initial");
  const current = getAvatar(value) ? value : null;

  return (
    <fieldset className="avatar-picker">
      <legend className="sr-only">{t("account.avatar")}</legend>
      {options.map((option) => {
        const checked = current === option.id;
        return (
          <label
            key={option.id ?? "initial"}
            className={`avatar-option ${checked ? "checked" : ""}`}
            title={labelOf(option)}
          >
            <input
              type="radio"
              name={name}
              checked={checked}
              onChange={() => onChange(option.id)}
            />
            {option.id ? (
              <AvatarArt avatar={option} />
            ) : (
              <span className="avatar avatar-initial" aria-hidden="true">
                {(username || "?").charAt(0).toUpperCase()}
              </span>
            )}
            <span className="sr-only">{labelOf(option)}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

export default AvatarPicker;
