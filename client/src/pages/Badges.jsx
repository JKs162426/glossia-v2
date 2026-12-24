import { useApi } from "../hooks/useApi";
import { badgeText, earnedOn } from "../lib/badges";
import Loader from "../components/Loader";
import { BadgeMedal } from "../components/Badge";
import { useI18n } from "../i18n/i18n-context";
import "./Badges.css";

// Every badge: earned ones in color with their date, the rest gray with how
// to earn them.
function Badges() {
  const { t, locale } = useI18n();
  const { data, loading, error, reload } = useApi("/users/me/badges");
  const earned = data?.badges.filter((badge) => badge.earnedAt).length ?? 0;

  return (
    <div className="page badges-page">
      <header className="page-header">
        <div>
          <h1>{t("badges.title")}</h1>
          <p>
            {data
              ? t("badges.earnedCount", { earned, total: data.badges.length })
              : t("badges.intro")}
          </p>
        </div>
      </header>

      {loading && <Loader />}
      {error && (
        <div className="alert alert-error">
          {error}{" "}
          <button className="btn btn-sm btn-secondary" onClick={reload}>
            {t("common.retry")}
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
              <h2 className="badge-card-name">{badgeText(t, badge, "name")}</h2>
              <p className="badge-card-description">{badgeText(t, badge, "description")}</p>
              <p className="badge-card-status">
                {badge.earnedAt
                  ? t("badges.earnedOn", { date: earnedOn(badge.earnedAt, locale) })
                  : t("badges.notEarned")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Badges;
