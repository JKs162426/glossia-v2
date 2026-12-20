import { useId } from "react";
import { getAvatar } from "../lib/avatars";

// One avatar drawing (lib/avatars.js), filling its box. Decorative: the name
// next to it, or the picker's label, says whose or which it is.
export function AvatarArt({ avatar }) {
  const gradient = useId();
  const [from, to] = avatar.colors;
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="24" fill={`url(#${gradient})`} />
      <g fill={avatar.ink} stroke={avatar.ink}>
        {avatar.shapes.map(([Tag, attrs], i) => (
          <Tag key={i} {...attrs} />
        ))}
      </g>
    </svg>
  );
}

// The learner's avatar: the one they picked, or their initial on the
// gradient. `size`: "sm" (26 px), "md" (36 px) or "lg" (56 px).
export function UserAvatar({ user, size = "md", className = "" }) {
  const avatar = getAvatar(user?.avatar);
  const sizeClass = size === "md" ? "" : `avatar-${size}`;
  if (avatar) {
    return (
      <span className={`avatar avatar-art ${sizeClass} ${className}`} aria-hidden="true">
        <AvatarArt avatar={avatar} />
      </span>
    );
  }
  return (
    <span className={`avatar ${sizeClass} ${className}`} aria-hidden="true">
      {(user?.username || "?").charAt(0).toUpperCase()}
    </span>
  );
}
