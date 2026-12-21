import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth-context";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { getLanguage } from "../lib/languages";
import { capitalize } from "../lib/words";
import { rememberStreak, streakIncrease } from "../lib/streakMemory";
import { xpLevel } from "../lib/xpLevel";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { StreakFlame } from "../components/StreakFlame";
import { BadgeShelf } from "../components/Badge";
import "./Home.css";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 19) return "Good afternoon";
  return "Good evening";
};

const weekdayFormat = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });
const fullDateFormat = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function WeeklyChart({ week }) {
  const max = Math.max(...week.map((d) => d.xp), 1);
  const total = week.reduce((sum, d) => sum + d.xp, 0);

  return (
    <div className="card">
      <h3 className="section-title">
        This week <span className="chart-total">{total} XP</span>
      </h3>
      <div className="week-chart" role="list" aria-label="XP earned per day this week">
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
                {isToday ? "Today" : weekdayFormat.format(date)}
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
  return (
    <div className="card review-card">
      <span className="icon-tile">
        <Icon name="repeat" size={22} />
      </span>
      <div className="review-card-text">
        <h3>Review due</h3>
        <p>
          {due > 0
            ? `You have ${due} ${due === 1 ? "word" : "words"} to review today.`
            : "Nothing to review today. Cards you practice come back here when they're due."}
        </p>
      </div>
      {due > 0 && (
        <Link to="/flashcards/review" className="btn btn-primary">
          Review now <Icon name="arrow-right" size={18} />
        </Link>
      )}
    </div>
  );
}

function ContinueCard({ nextLesson, levels }) {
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
            <p>
              {nextLesson.type === "checkpoint"
                ? "Unit checkpoint — prove what you've learned."
                : "Your next lesson is ready."}
            </p>
            <Link to={`/learn/${nextLesson.id}`} className="btn btn-primary">
              Continue learning <Icon name="arrow-right" size={18} />
            </Link>
          </>
        ) : (
          <>
            <span className="badge">All done</span>
            <h2 className="continue-title">
              <span className="icon-tile">
                <Icon name="trophy" size={22} />
              </span>
              You finished A1 and A2!
            </h2>
            <p>Keep your words fresh with flashcards.</p>
            <Link to="/flashcards" className="btn btn-primary">
              Practice flashcards <Icon name="arrow-right" size={18} />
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
                aria-label={`${level.id} progress`}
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
  const { targetLanguage } = useLanguage();
  const language = getLanguage(targetLanguage);
  const { data, loading, error, reload } = useApi(
    `/stats/overview?language=${targetLanguage}`,
  );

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
    { label: "Day streak", value: data.streak, icon: "flame", gain: streakGain },
    {
      label: "Total XP",
      value: data.totalXp,
      icon: "bolt",
      badge: `Level ${xpLevel(data.totalXp)}`,
    },
    { label: `${language.label} words learned`, value: data.wordsLearned, icon: "book" },
    { label: "Flashcards reviewed", value: data.flashcardsReviewed, icon: "cards" },
  ];

  return (
    <div className="page dashboard">
      <header className="page-header">
        <div>
          <h1>
            {greeting()}, {user?.username}!
          </h1>
          <p>
            You're learning <LanguageMark code={language.code} size="sm" className="lang-mark-inline" />{" "}
            {language.label}. Ready for today's practice?
          </p>
        </div>
      </header>

      {loading && <Loader />}
      {error && (
        <div className="alert alert-error dashboard-error">
          {error}{" "}
          <button className="btn btn-sm btn-secondary" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <ContinueCard nextLesson={data.nextLesson} levels={data.levels} />

          <ReviewCard due={data.reviewsDue} />

          <div className="stats-grid">
            {stats.map((stat) => (
              <div key={stat.label} className="card stat-card">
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
                Recent flashcards <Link to="/flashcards">Practice</Link>
              </h3>
              {data.recentSessions.length === 0 ? (
                <p className="empty-state">No sessions yet. Try a deck!</p>
              ) : (
                <ul className="activity-list">
                  {data.recentSessions.map((s) => (
                    <li key={s.id}>
                      <span className="icon-tile icon-tile-sm">
                        <Icon name={s.icon} size={16} />
                      </span>
                      <span className="activity-main">
                        {s.category}
                        <small>{getLanguage(s.language).label}</small>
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
                Recent favorites <Link to="/favorites">See all ({data.favorites})</Link>
              </h3>
              {data.recentFavorites.length === 0 ? (
                <p className="empty-state">
                  No favorites yet. Ask{" "}
                  <Link to="/iris" className="inline-link">
                    Iris
                  </Link>{" "}
                  about a word and save it here.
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
