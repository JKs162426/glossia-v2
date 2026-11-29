import { Link } from "react-router-dom";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import { getLanguage } from "../lib/languages";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import "./CategorySelect.css";

function DeckCard({ to, icon, name, count, emptyText = "No cards yet" }) {
  const empty = count === 0;
  const content = (
    <>
      <span className="icon-tile icon-tile-lg deck-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{name}</h3>
      <span className="deck-count">
        {empty ? emptyText : `${count} ${count === 1 ? "card" : "cards"}`}
      </span>
    </>
  );

  return empty ? (
    <div className="card deck-card disabled" aria-disabled="true">
      {content}
    </div>
  ) : (
    <Link to={to} className="card card-interactive deck-card">
      {content}
    </Link>
  );
}

function CategorySelect() {
  const { targetLanguage } = useLanguage();
  const language = getLanguage(targetLanguage);
  const categories = useApi(`/categories?language=${targetLanguage}`, { cache: true });
  const favorites = useApi(`/favorites?language=${targetLanguage}`);
  const due = useApi(`/flashcards/due?language=${targetLanguage}`);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Flashcards</h1>
          <p>
            Pick a deck to practice your{" "}
            <LanguageMark code={language.code} size="sm" className="lang-mark-inline" />{" "}
            {language.label} vocabulary.
          </p>
        </div>
      </header>

      {categories.loading && <Loader />}
      {categories.error && <p className="alert alert-error">{categories.error}</p>}

      {categories.data && (
        <>
          <h2 className="section-title">Your decks</h2>
          <div className="deck-grid deck-grid-personal">
            <DeckCard
              to="/flashcards/review"
              icon="repeat"
              name="Due for review"
              count={due.data?.total ?? 0}
              emptyText="Nothing due today"
            />
            <DeckCard
              to="/flashcards/favorites"
              icon="star"
              name="My favorites"
              count={favorites.data?.length ?? 0}
            />
          </div>

          <h2 className="section-title">Topics</h2>
          <div className="deck-grid">
            {categories.data.map((cat) => (
              <DeckCard
                key={cat.id}
                to={`/flashcards/${cat.id}`}
                icon={cat.icon}
                name={cat.name}
                count={cat.word_count}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default CategorySelect;
