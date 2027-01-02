import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { celebrationFor, defaultLevelId } from "../lib/path";
import { capitalize } from "../lib/words";
import { useI18n } from "../i18n/i18n-context";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import "./Learn.css";

function Stars({ count }) {
  const { t } = useI18n();
  return (
    <span className="node-stars" role="img" aria-label={t("lesson.stars", { stars: count })}>
      {[1, 2, 3].map((n) => (
        <Icon
          key={n}
          name="star"
          size={13}
          filled
          className={n <= count ? "on" : ""}
          style={{ "--n": n }}
        />
      ))}
    </span>
  );
}

// What a node shows inside its shape: a lesson is a rounded square (a check
// once done, a star when it's next), a checkpoint is a diamond with a star
// that fills in once it's passed. Anything locked shows a lock.
const nodeIcon = (node) => {
  if (node.status === "locked") return { name: "lock", filled: false };
  if (node.type === "checkpoint") return { name: "star", filled: node.status === "completed" };
  return node.status === "completed" ? { name: "check", filled: false } : { name: "star", filled: true };
};

const NODE_LABELS = {
  locked: "learn.nodeLocked",
  completed: "learn.nodeCompleted",
  current: "learn.nodeStart",
  available: "learn.nodeStart",
};

// `celebrate`: "completed" for the node just finished, "unlocked" for the one
// it opened (shown with its lock coming off), null otherwise.
function PathNode({ node, celebrate }) {
  const { t } = useI18n();
  const icon = nodeIcon(node);
  const label = t(NODE_LABELS[node.status], { title: node.title });

  const content = (
    <>
      <span className="node-shape" aria-hidden="true">
        {/* Turned back upright inside the checkpoint's diamond. */}
        <span className="node-glyph">
          <Icon name={icon.name} size={icon.name === "lock" ? 24 : 28} filled={icon.filled} />
          {celebrate === "unlocked" && <Icon name="lock" size={24} className="unlock-lock" />}
        </span>
      </span>
      <span className="node-title">{node.title}</span>
      {/* After the title, so the visible text reads "Hello! Start" like the
          label "Hello! — start". CSS places the bubble above the shape. */}
      {node.status === "current" && <span className="node-bubble">{t("learn.start")}</span>}
      {node.status === "completed" && <Stars count={node.stars} />}
    </>
  );

  const className = `path-node ${node.status} ${node.type} ${celebrate ? `just-${celebrate}` : ""}`;

  return node.status === "locked" ? (
    <div
      className={className}
      aria-label={label}
      title={t("learn.finishFirst")}
      data-node-id={node.id}
    >
      {content}
    </div>
  ) : (
    <Link
      to={`/learn/${node.id}`}
      className={className}
      aria-label={label}
      data-node-id={node.id}
    >
      {content}
    </Link>
  );
}

const percent = (level) => (level.total ? Math.round((level.completed / level.total) * 100) : 0);

// A1 | A2 | B1 | B2, each with its progress. The WAI-ARIA tabs pattern: one
// tab in the Tab order (the selected one), arrow keys and Home/End move
// between them, and moving selects (the panels are already loaded).
function LevelTabs({ levels, selectedId, onSelect }) {
  const { t } = useI18n();
  const tabs = useRef(new Map());

  const onKeyDown = (event) => {
    const index = levels.findIndex((level) => level.id === selectedId);
    const last = levels.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    onSelect(levels[next].id);
    tabs.current.get(levels[next].id)?.focus();
  };

  return (
    <div className="level-tabs" role="tablist" aria-label={t("learn.levels")}>
      {levels.map((level) => {
        const selected = level.id === selectedId;
        const soon = level.status === "coming_soon";
        return (
          <button
            key={level.id}
            ref={(el) => tabs.current.set(level.id, el)}
            type="button"
            role="tab"
            id={`level-tab-${level.id}`}
            aria-selected={selected}
            aria-controls={`level-panel-${level.id}`}
            tabIndex={selected ? 0 : -1}
            className={`level-tab ${level.status} ${selected ? "selected" : ""}`}
            onClick={() => onSelect(level.id)}
            onKeyDown={onKeyDown}
          >
            <span className="level-tab-name">
              {level.status === "locked" && (
                <Icon name="lock" size={13} label={t("learn.locked")} />
              )}{" "}
              {level.id}
            </span>{" "}
            {soon ? (
              <span className="level-tab-meta">
                <span className="soon-long">{t("learn.comingSoon")}</span>
                <span className="soon-short" aria-hidden="true">
                  {t("learn.soon")}
                </span>
              </span>
            ) : (
              <>
                <span className="level-tab-meta" aria-hidden="true">
                  {level.completed}/{level.total}
                </span>
                <span className="sr-only">
                  {t("learn.tabProgress", { completed: level.completed, total: level.total })}
                </span>
                <span className="level-tab-bar" aria-hidden="true">
                  <span style={{ width: `${percent(level)}%` }} />
                </span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ComingSoon({ level }) {
  const { t } = useI18n();
  return (
    <div className="card level-soon">
      <span className="icon-tile icon-tile-lg">
        <Icon name="sparkles" size={26} />
      </span>
      <h2>{t("learn.comingSoonTitle", { level: level.id })}</h2>
      <p>{t("learn.comingSoonText")}</p>
    </div>
  );
}

function UnitHeader({ unit, number }) {
  const { t } = useI18n();
  return (
    <div className="unit-header">
      <span className="icon-tile">
        <Icon name={unit.icon} size={22} />
      </span>
      <div>
        <span className="unit-number">{t("learn.unit", { number })}</span>
        <h3>{unit.title}</h3>
      </div>
    </div>
  );
}

// A locked level as a preview of what's ahead: each lesson with its words,
// none of them a link, under a note saying which level opens it.
function LockedPreview({ level, previous, language, onGoTo }) {
  const { t } = useI18n();
  return (
    <>
      {previous && (
        <div className="card locked-note">
          <span className="icon-tile">
            <Icon name="lock" size={22} />
          </span>
          <p>{t("learn.lockedText", { previous: previous.id, level: level.id })}</p>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => onGoTo(previous.id)}
          >
            {t("learn.goTo", { level: previous.id })}
          </button>
        </div>
      )}

      {level.units.map((unit, u) => (
        <div key={unit.id} className="unit">
          <UnitHeader unit={unit} number={u + 1} />
          <ol className="preview-lessons">
            {unit.nodes.map((node) => (
              <li key={node.id} className={`preview-lesson ${node.type}`} data-node-id={node.id}>
                <div className="preview-lesson-head">
                  <Icon name="lock" size={16} />
                  <h4>{node.title}</h4>
                  <span className="preview-count">
                    {node.type === "checkpoint"
                      ? t("learn.checkpointPreview")
                      : t("learn.wordCount", { count: node.wordCount })}
                  </span>
                </div>
                {node.words?.length > 0 && (
                  <ul
                    className="preview-words"
                    aria-label={t("learn.wordsIn", { title: node.title })}
                  >
                    {node.words.map((word, i) => (
                      <li key={i}>
                        <span className="preview-term" lang={language}>
                          {capitalize(word.term)}
                        </span>
                        {word.hint && (
                          <span className="preview-hint" lang={`${language}-Latn`}>
                            {word.hint}
                          </span>
                        )}
                        <span className="preview-dot" aria-hidden="true">
                          ·
                        </span>
                        <span className="preview-meaning">{capitalize(word.meaning)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </>
  );
}

function LevelPanel({ level, previous, language, openedLevelId, celebrateFor, onGoTo }) {
  const opened = level.id === openedLevelId;
  return (
    <section
      className="level"
      role="tabpanel"
      id={`level-panel-${level.id}`}
      aria-labelledby={`level-tab-${level.id}`}
    >
      {level.status === "coming_soon" ? (
        <ComingSoon level={level} />
      ) : (
        <>
          <div className={`level-header card ${opened ? "just-opened" : ""}`}>
            <div className="level-tag">
              {level.id}
              {opened && <Icon name="sparkles" size={22} className="level-sparkles" />}
            </div>
            <div className="level-info">
              <h2>{level.title}</h2>
              <p>{level.description}</p>
              <div className="level-meter">
                <div className="progress">
                  <div className="progress-fill" style={{ width: `${percent(level)}%` }} />
                </div>
                <span>
                  {level.completed}/{level.total}
                </span>
              </div>
            </div>
          </div>

          {level.status === "locked" ? (
            <LockedPreview level={level} previous={previous} language={language} onGoTo={onGoTo} />
          ) : (
            level.units.map((unit, u) => (
              <div key={unit.id} className="unit">
                <UnitHeader unit={unit} number={u + 1} />
                <div className="unit-path">
                  {unit.nodes.map((node) => (
                    <PathNode key={node.id} node={node} celebrate={celebrateFor(node.id)} />
                  ))}
                </div>
              </div>
            ))
          )}
        </>
      )}
    </section>
  );
}

function Learn() {
  const { targetLanguage, baseLanguage } = useLanguage();
  const { t, rich, languageName } = useI18n();
  const { data, loading, error, reload } = useApi(`/learn/path?language=${targetLanguage}`, {
    base: baseLanguage,
  });
  const location = useLocation();
  const navigate = useNavigate();
  const pathRef = useRef(null);

  // Set by the results screen after a first completion. Kept in state and
  // cleared from history, so a reload or "back" doesn't replay the animation.
  const [justCompleted] = useState(() => location.state?.justCompleted ?? null);
  const celebration = celebrationFor(data?.levels, justCompleted);
  const levels = data?.levels;

  // The tab the learner picked, for this language; until then (or in another
  // language) the default one.
  const [picked, setPicked] = useState(null);
  const pickedId =
    picked?.language === targetLanguage && levels?.some((level) => level.id === picked.id)
      ? picked.id
      : null;
  const selectedId = pickedId ?? defaultLevelId(levels, celebration);
  const selectedIndex = levels?.findIndex((level) => level.id === selectedId) ?? -1;
  const selected = levels?.[selectedIndex];
  const pick = (id) => setPicked({ language: targetLanguage, id });
  // From a locked level's note: open the level before it, and put the focus
  // on its tab, since the button that had it goes away with the panel.
  const goTo = (id) => {
    pick(id);
    document.getElementById(`level-tab-${id}`)?.focus();
  };

  useEffect(() => {
    if (justCompleted) navigate(location.pathname, { replace: true, state: null });
  }, [justCompleted, navigate, location.pathname]);

  // Bring the node that was just unlocked (or finished, at the very end) into view.
  const focusId = celebration.unlockedId || celebration.completedId;
  useEffect(() => {
    if (!focusId) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    pathRef.current
      ?.querySelector(`[data-node-id="${focusId}"]`)
      ?.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, [focusId]);

  const celebrateFor = (id) =>
    id === celebration.completedId ? "completed" : id === celebration.unlockedId ? "unlocked" : null;

  return (
    <div className="page learn" ref={pathRef}>
      <header className="page-header">
        <div>
          <h1>
            {rich("learn.title", {
              language: languageName(targetLanguage, { inSentence: true }),
              mark: <LanguageMark code={targetLanguage} size="lg" className="lang-mark-inline" />,
            })}
          </h1>
          <p>{t("learn.intro")}</p>
        </div>
      </header>

      {loading && <Loader label={t("learn.loading")} />}
      {error && (
        <div className="alert alert-error">
          {error}{" "}
          <button className="btn btn-sm btn-secondary" onClick={reload}>
            {t("common.retry")}
          </button>
        </div>
      )}

      {data?.available === false && (
        <div className="card locked-note">
          <span className="icon-tile">
            <Icon name="sparkles" size={22} />
          </span>
          <p>
            {t("learn.languageSoon", {
              language: languageName(targetLanguage, { inSentence: true }),
            })}
          </p>
        </div>
      )}

      {selected && (
        <>
          <LevelTabs levels={levels} selectedId={selectedId} onSelect={pick} />
          <LevelPanel
            key={selected.id}
            level={selected}
            previous={levels[selectedIndex - 1]}
            language={targetLanguage}
            onGoTo={goTo}
            openedLevelId={celebration.openedLevelId}
            celebrateFor={celebrateFor}
          />
        </>
      )}
    </div>
  );
}

export default Learn;
