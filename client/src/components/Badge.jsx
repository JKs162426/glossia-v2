import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { TOAST_MS, earnedBadges, earnedOn } from "../lib/badges";
import { Icon } from "./Icon";
import "./Badge.css";

const ICON_SIZES = { sm: 20, md: 26, lg: 34 };

// A badge's round medal. Decorative: the text next to it says which badge it
// is and whether it's earned. Locked badges are gray, with a small lock.
export function BadgeMedal({ badge, earned, size = "md" }) {
  return (
    <span
      className={`badge-medal badge-medal-${size} ${earned ? "earned" : "locked"}`}
      aria-hidden="true"
    >
      <Icon name={badge.icon} size={ICON_SIZES[size]} />
      {!earned && (
        <span className="badge-medal-lock">
          <Icon name="lock" size={12} />
        </span>
      )}
    </span>
  );
}

// The learner's earned badges, newest first, for the dashboard and the
// account page. Hovering a medal shows its name and date; the full list is
// on /badges. `headingLevel` fits the page's outline.
export function BadgeShelf({ className = "", headingLevel = 3 }) {
  const Heading = `h${headingLevel}`;
  const { data, error } = useApi("/users/me/badges");
  const earned = earnedBadges(data?.badges ?? []);

  return (
    <section className={`card badge-shelf ${className}`} aria-labelledby="badge-shelf-title">
      <Heading className="section-title" id="badge-shelf-title">
        <span>
          Badges
          {data && (
            <span className="badge-shelf-count">
              {earned.length} of {data.badges.length}
            </span>
          )}
        </span>
        <Link to="/badges">See all</Link>
      </Heading>
      {error && <p className="empty-state">Couldn't load your badges.</p>}
      {data &&
        (earned.length === 0 ? (
          <p className="empty-state">
            No badges yet. Finish lessons and review flashcards to earn them.
          </p>
        ) : (
          <ul className="badge-shelf-list">
            {earned.map((badge) => (
              <li key={badge.id} className="badge-shelf-item">
                <BadgeMedal badge={badge} earned size="sm" />
                <span className="badge-tooltip">
                  <strong>{badge.name}</strong> · {earnedOn(badge.earnedAt)}
                </span>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

// Announces the badges a lesson or flashcard session just earned. The live
// region is always there, so screen readers read the toast when it appears.
export function BadgeToast({ badges }) {
  const [closed, setClosed] = useState(false);
  const [paused, setPaused] = useState(false);
  const show = badges?.length > 0 && !closed;

  useEffect(() => {
    if (!show || paused) return;
    const timer = setTimeout(() => setClosed(true), TOAST_MS);
    return () => clearTimeout(timer);
  }, [show, paused]);

  return (
    <div className="badge-toast-region" role="status">
      {show && (
        <div
          className="badge-toast"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <ul className="badge-toast-list">
            {badges.map((badge) => (
              <li key={badge.id} className="badge-toast-item">
                <BadgeMedal badge={badge} earned size="sm" />
                <span>
                  <strong>You earned: {badge.name}!</strong>
                  <small>{badge.description}</small>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/badges" className="badge-toast-link">
            See your badges
          </Link>
          <button
            type="button"
            className="icon-btn badge-toast-close"
            onClick={() => setClosed(true)}
            aria-label="Close"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
