import { useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { capitalize } from "../lib/words";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { SpeakButton } from "../components/SpeakButton";
import { useI18n } from "../i18n/i18n-context";
import "./Favorites.css";

function Favorites() {
  const { targetLanguage } = useLanguage();
  const { t, languageName } = useI18n();
  const { data: favorites, loading, error, setData } = useApi("/favorites");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const deleteFavorite = async (favorite) => {
    setDeleteError("");
    const remove = () => setData((list) => list.filter((f) => f.id !== favorite.id)); // optimistic
    // Where the browser supports it, the card fades out and the others slide
    // into its place (each card has a view-transition-name); elsewhere it's instant.
    if (document.startViewTransition) {
      document.startViewTransition(() => flushSync(remove));
    } else {
      remove();
    }
    try {
      await api.delete(`/favorites/${favorite.id}`);
    } catch {
      setData((list) => [favorite, ...list]);
      setDeleteError(t("favorites.removeError", { word: capitalize(favorite.word) }));
    }
  };

  const languagesInUse = [...new Set((favorites || []).map((f) => f.language))];
  const query = search.trim().toLowerCase();
  const visible = (favorites || []).filter(
    (f) =>
      (filter === "all" || f.language === filter) &&
      (!query ||
        f.word.toLowerCase().includes(query) ||
        f.translation.toLowerCase().includes(query)),
  );
  const practiceCount = (favorites || []).filter((f) => f.language === targetLanguage).length;

  return (
    <div className="page favorites">
      <header className="page-header">
        <div>
          <h1>{t("favorites.title")}</h1>
          <p>{t("favorites.intro")}</p>
        </div>
        {practiceCount > 0 && (
          <Link to="/flashcards/favorites" className="btn btn-primary">
            <Icon name="cards" size={18} />{" "}
            {t("favorites.practice", {
              count: practiceCount,
              language: languageName(targetLanguage, { inSentence: true }),
            })}
          </Link>
        )}
      </header>

      {loading && <Loader />}
      {error && <p className="alert alert-error">{error}</p>}
      {deleteError && <p className="alert alert-error favorites-alert">{deleteError}</p>}

      {favorites && favorites.length === 0 && (
        <div className="card empty-state">
          <span className="icon-tile icon-tile-lg empty-icon">
            <Icon name="star" size={26} />
          </span>
          <p>{t("favorites.none")}</p>
          <Link to="/iris" className="btn btn-primary favorites-cta">
            {t("favorites.askIris")}
          </Link>
        </div>
      )}

      {favorites && favorites.length > 0 && (
        <>
          <div className="favorites-toolbar">
            <input
              className="input favorites-search"
              type="search"
              placeholder={t("favorites.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={t("favorites.searchLabel")}
            />
            {languagesInUse.length > 1 && (
              <div className="chips" role="group" aria-label={t("favorites.filter")}>
                <button
                  className={`chip ${filter === "all" ? "active" : ""}`}
                  onClick={() => setFilter("all")}
                  aria-pressed={filter === "all"}
                >
                  {t("favorites.all")}
                </button>
                {languagesInUse.map((code) => (
                  <button
                    key={code}
                    className={`chip ${filter === code ? "active" : ""}`}
                    onClick={() => setFilter(code)}
                    aria-pressed={filter === code}
                  >
                    <LanguageMark code={code} size="sm" /> {languageName(code)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="empty-state">{t("favorites.noMatch")}</p>
          ) : (
            <div className="favorites-grid">
              {visible.map((fav) => {
                return (
                  <article
                    key={fav.id}
                    className="card card-interactive favorite-card"
                    style={{ viewTransitionName: `favorite-${fav.id}` }}
                  >
                    <span className="favorite-lang">
                      <LanguageMark code={fav.language} size="sm" /> {languageName(fav.language)}
                    </span>
                    <h3 lang={fav.language}>{capitalize(fav.word)}</h3>
                    <p>{capitalize(fav.translation)}</p>
                    <div className="favorite-actions">
                      <SpeakButton
                        text={fav.word}
                        language={fav.language}
                        className="icon-btn"
                        size={18}
                      />
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => deleteFavorite(fav)}
                        aria-label={t("favorites.removeLabel", { word: capitalize(fav.word) })}
                      >
                        <Icon name="trash" size={16} /> {t("favorites.remove")}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Favorites;
