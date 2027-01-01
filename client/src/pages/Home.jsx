import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { capitalize } from "../lib/words";
import { rememberStreak, streakIncrease } from "../lib/streakMemory";
import { xpLevel } from "../lib/xpLevel";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { StreakFlame } from "../components/StreakFlame";
import { BadgeShelf } from "../components/Badge";
import { useI18n } from "../i18n/i18n-context";
import "./Home.css";

// The key of the greeting for the time of day.
const greetingKey = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "home.morning";
  if (hour < 19) return "home.afternoon";
  return "home.evening";
};

function WeeklyChart({ week }) {
  const { t, locale } = useI18n();
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const fullDateFormat = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const max = Math.max(...week.map((d) => d.xp), 1);
  const total = week.reduce((sum, d) => sum + d.xp, 0);

  return (
    <div className="card">
      <h3 className="section-title">
        {t("home.thisWeek")} <span className="chart-total">{total} XP</span>
      </h3>
      <div className="week-chart" role="list" aria-label={t("home.weekChart")}>
        {week.map((d, i) => {
          const date = new Date(`${d.day}T00:00:00Z`);
          const isToday = i === week.length - 1;
          return (
            <div
              key={d.day}
              className="week-bar-col"
              role="listitem"
              aria-label={`${fullDateFormat.format(date)}: ${d.xp} XP`}
            >
              <div className="week-bar-track">
                <span className="week-tooltip">
                  {fullDateFormat.format(date)} · {d.xp} XP
                </span>
                <div
                  className={`week-bar ${d.xp === 0 ? "empty" : ""}`}
                  style={{ height: d.xp ? `${(d.xp / max) * 100}%` : undefined, "--i": i }}
                />
              </div>
              <span className={`week-label ${isToday ? "today" : ""}`}>
                {isToday ? t("common.today") : weekdayFormat.format(date)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Spaced repetition: the flashcards due today in the learner's calendar.
function ReviewCard({ due }) {
  const { t } = useI18n();
  return (
    <div className="card review-card">
      <span className="icon-tile">
        <Icon name="repeat" size={22} />
      </span>
      <div className="review-card-text">
        <h3>{t("home.reviewTitle")}</h3>
        <p>{due > 0 ? t("home.reviewDue", { count: due }) : t("home.reviewNone")}</p>
      </div>
      {due > 0 && (
        <Link to="/flashcards/review" className="btn btn-primary">
          {t("home.reviewNow")} <Icon name="arrow-right" size={18} />
        </Link>
      )}
    </div>
  );
}

function ContinueCard({ nextLesson, levels }) {
  const { t } = useI18n();
  return (
    <div className="card continue-card">
      <div className="continue-main">
        {nextLesson ? (
          <>
            <span className="badge">
              {nextLesson.level} · {nextLesson.unitTitle}
            </span>
            <h2 className="continue-title">
              <span className="icon-tile">
                <Icon name={nextLesson.unitIcon} size={22} />
              </span>
              {nextLesson.title}
            </h2>
            <p>{nextLesson.type === "checkpoint" ? t("home.checkpoint") : t("home.nextReady")}</p>
            <Link to={`/learn/${nextLesson.id}`} className="btn btn-primary">
              {t("home.continue")} <Icon name="arrow-right" size={18} />
            </Link>
          </>
        ) : (
          <>
            <span className="badge">{t("home.allDone")}</span>
            <h2 className="continue-title">
              <span className="icon-tile">
                <Icon name="trophy" size={22} />
              </span>
              {t("home.finished")}
            </h2>
            <p>{t("home.keepFresh")}</p>
            <Link to="/flashcards" className="btn btn-primary">
              {t("home.practiceFlashcards")} <Icon name="arrow-right" size={18} />
            </Link>
          </>
        )}
      </div>

      <div className="continue-levels">
        {levels.map((level) => {
          const pct = Math.round((level.completed / level.total) * 100);
          return (
            <div key={level.id} className="level-progress">
              <div className="level-progress-label">
                <strong>{level.id}</strong> <span>{level.title}</span>
                <span className="level-progress-pct">{pct}%</span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-label={t("home.levelProgress", { level: level.id })}
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Home() {
  const { user } = useAuth();
  const { targetLanguage, baseLanguage } = useLanguage();
  const { t, rich, languageName } = useI18n();
  const { data, loading, error, reload } = useApi(`/stats/overview?language=${targetLanguage}`, {
    base: baseLanguage,
  });

  // "+1" next to the streak, only on the first visit after it went up.
  const userId = user?.id;
  const streakGain = useMemo(
    () => (data && userId ? streakIncrease(userId, data.streak) : 0),
    [data, userId],
  );
  useEffect(() => {
    if (data && userId) rememberStreak(userId, data.streak);
  }, [data, userId]);

  const stats = data && [
    { id: "streak", label: t("home.streak"), value: data.streak, icon: "flame", gain: streakGain },
    {
      id: "xp",
      label: t("home.totalXp"),
      value: data.totalXp,
      icon: "bolt",
      badge: t("home.level", { level: xpLevel(data.totalXp) }),
    },
    {
      id: "words",
      label: t("home.wordsLearned", {
        language: languageName(targetLanguage, { inSentence: true }),
      }),
      value: data.wordsLearned,
      icon: "book",
    },
    {
      id: "flashcards",
      label: t("home.flashcardsReviewed"),
      value: data.flashcardsReviewed,
      icon: "cards",
    },
  ];

  return (
    <div className="page dashboard">
      <header className="page-header">
        <div>
          <h1>{t(greetingKey(), { name: user?.username })}</h1>
          <p>
            {rich("home.learning", {
              mark: <LanguageMark code={targetLanguage} size="sm" className="lang-mark-inline" />,
              language: languageName(targetLanguage),
            })}
          </p>
        </div>
      </header>

      {loading && <Loader />}
      {error && (
        <div className="alert alert-error dashboard-error">
          {error}{" "}
          <button className="btn btn-sm btn-secondary" onClick={reload}>
            {t("common.retry")}
          </button>
        </div>
      )}

      {data && (
        <>
          <ContinueCard nextLesson={data.nextLesson} levels={data.levels} />

          <ReviewCard due={data.reviewsDue} />

          <div className="stats-grid">
            {stats.map((stat) => (
              <div key={stat.id} className="card stat-card">
                {stat.icon === "flame" ? (
                  <span className={`icon-tile stat-icon ${stat.value > 0 ? "stat-icon-fire" : ""}`}>
                    <StreakFlame active={stat.value > 0} size={22} />
                  </span>
                ) : (
                  <span className="icon-tile stat-icon">
                    <Icon name={stat.icon} size={20} />
                  </span>
                )}
                <span className="stat-value">
                  {stat.value}
                  {stat.gain > 0 && <span className="stat-gain">+{stat.gain}</span>}
                </span>
                <span className="stat-label">{stat.label}</span>
                {stat.badge && <span className="stat-badge">{stat.badge}</span>}
              </div>
            ))}
          </div>

          <div className="dashboard-sections">
            <WeeklyChart week={data.week} />

            <div className="card">
              <h3 className="section-title">
                {t("home.recentFlashcards")} <Link to="/flashcards">{t("common.practice")}</Link>
              </h3>
              {data.recentSessions.length === 0 ? (
                <p className="empty-state">{t("home.noSessions")}</p>
              ) : (
                <ul className="activity-list">
                  {data.recentSessions.map((s) => (
                    <li key={s.id}>
                      <span className="icon-tile icon-tile-sm">
                        <Icon name={s.icon} size={16} />
                      </span>
                      <span className="activity-main">
                        {s.deck === "review" || s.deck === "favorites"
                          ? t(`decks.${s.deck}`)
                          : s.category}
                        <small>{languageName(s.language)}</small>
                      </span>
                      <span className="activity-score">
                        {s.correct}/{s.total}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <BadgeShelf className="dashboard-wide" />

            <div className="card dashboard-wide">
              <h3 className="section-title">
                {t("home.recentFavorites")}{" "}
                <Link to="/favorites">{t("home.seeAllCount", { count: data.favorites })}</Link>
              </h3>
              {data.recentFavorites.length === 0 ? (
                <p className="empty-state">
                  {rich("home.noFavorites", {
                    iris: (
                      <Link to="/iris" className="inline-link">
                        Iris
                      </Link>
                    ),
                  })}
                </p>
              ) : (
                <div className="favorites-strip">
                  {data.recentFavorites.map((f) => (
                    <div key={f.id} className="favorite-chip">
                      <LanguageMark code={f.language} size="sm" />
                      <strong>{capitalize(f.word)}</strong>
                      <span>{capitalize(f.translation)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Home;
