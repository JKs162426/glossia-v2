import { useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { getLanguage } from "../lib/languages";
import { capitalize } from "../lib/words";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { SpeakButton } from "../components/SpeakButton";
import "./Favorites.css";

function Favorites() {
  const { targetLanguage } = useLanguage();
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
      setDeleteError(`Couldn't remove “${capitalize(favorite.word)}”. Try again.`);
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
  const target = getLanguage(targetLanguage);

  return (
    <div className="page favorites">
      <header className="page-header">
        <div>
          <h1>Favorites</h1>
          <p>Words and phrases you've saved.</p>
        </div>
        {practiceCount > 0 && (
          <Link to="/flashcards/favorites" className="btn btn-primary">
            <Icon name="cards" size={18} /> Practice {practiceCount} {target.label} {practiceCount === 1 ? "word" : "words"}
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
          <p>No favorites yet. Ask Iris about a word and save it here.</p>
          <Link to="/iris" className="btn btn-primary favorites-cta">
            Ask Iris
          </Link>
        </div>
      )}

      {favorites && favorites.length > 0 && (
        <>
          <div className="favorites-toolbar">
            <input
              className="input favorites-search"
              type="search"
              placeholder="Search favorites…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search favorites"
            />
            {languagesInUse.length > 1 && (
              <div className="chips" role="group" aria-label="Filter by language">
                <button
                  className={`chip ${filter === "all" ? "active" : ""}`}
                  onClick={() => setFilter("all")}
                  aria-pressed={filter === "all"}
                >
                  All
                </button>
                {languagesInUse.map((code) => (
                  <button
                    key={code}
                    className={`chip ${filter === code ? "active" : ""}`}
                    onClick={() => setFilter(code)}
                    aria-pressed={filter === code}
                  >
                    <LanguageMark code={code} size="sm" /> {getLanguage(code).label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {visible.length === 0 ? (
            <p className="empty-state">No favorites match your search.</p>
          ) : (
            <div className="favorites-grid">
              {visible.map((fav) => {
                const lang = getLanguage(fav.language);
                return (
                  <article
                    key={fav.id}
                    className="card card-interactive favorite-card"
                    style={{ viewTransitionName: `favorite-${fav.id}` }}
                  >
                    <span className="favorite-lang">
                      <LanguageMark code={lang.code} size="sm" /> {lang.label}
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
                        aria-label={`Remove ${capitalize(fav.word)} from favorites`}
                      >
                        <Icon name="trash" size={16} /> Remove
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
