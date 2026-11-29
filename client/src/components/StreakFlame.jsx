import { useId } from "react";
import { ICONS } from "../lib/icons";
import { Icon } from "./Icon";
import "./StreakFlame.css";

const [OUTER, CORE] = ICONS.flame.map(([, attrs]) => attrs.d);

// The streak's fire. Lit (`active`), it's a blue flame that sways from its
// base with a bright core flickering at its own pace; the reduce-motion rule
// in index.css holds it still. Out (no streak), it's the plain gray outline.
export function StreakFlame({ active = true, size = 20, className = "" }) {
  // An id for the gradient, unique per flame; CSS url() can't take the colons.
  const fireId = `fire-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  if (!active) {
    return <Icon name="flame" size={size} className={`streak-flame-out ${className}`} />;
  }

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`streak-flame ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={fireId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#1d4ed8" />
          <stop offset="0.55" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#a5f3fc" />
        </linearGradient>
      </defs>
      <path
        className="streak-flame-outer"
        d={OUTER}
        fill={`url(#${fireId})`}
        stroke="#7dd3fc"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path className="streak-flame-core" d={CORE} fill="#e0f7ff" />
    </svg>
  );
}
