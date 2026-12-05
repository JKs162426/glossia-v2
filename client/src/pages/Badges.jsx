import { useApi } from "../hooks/useApi";
import { earnedOn } from "../lib/badges";
import Loader from "../components/Loader";
import { BadgeMedal } from "../components/Badge";
import "./Badges.css";

// Every badge: earned ones in color with their date, the rest gray with how
// to earn them.
function Badges() {
  const { data, loading, error, reload } = useApi("/users/me/badges");
  const earned = data?.badges.filter((badge) => badge.earnedAt).length ?? 0;

  return (
    <div className="page badges-page">
      <header className="page-header">
        <div>
          <h1>Badges</h1>
          <p>
            {data
              ? `You've earned ${earned} of ${data.badges.length}.`
              : "Milestones you reach as you practice."}
          </p>
        </div>
      </header>

      {loading && <Loader />}
      {error && (
        <div className="alert alert-error">
          {error}{" "}
          <button className="btn btn-sm btn-secondary" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {data && (
        <ul className="badges-grid">
          {data.badges.map((badge) => (
            <li
              key={badge.id}
              className={`card badge-card ${badge.earnedAt ? "earned" : "locked"}`}
            >
              <BadgeMedal badge={badge} earned={Boolean(badge.earnedAt)} size="lg" />
              <h2 className="badge-card-name">{badge.name}</h2>
              <p className="badge-card-description">{badge.description}</p>
              <p className="badge-card-status">
                {badge.earnedAt ? `Earned ${earnedOn(badge.earnedAt)}` : "Not earned yet"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Badges;
