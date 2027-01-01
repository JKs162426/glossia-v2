import { Link } from "react-router-dom";
import { useLanguage } from "../context/language-context";
import { useApi } from "../hooks/useApi";
import Loader from "../components/Loader";
import { Icon, LanguageMark } from "../components/Icon";
import { useI18n } from "../i18n/i18n-context";
import "./CategorySelect.css";

function DeckCard({ to, icon, name, count, emptyText }) {
  const { t } = useI18n();
  const empty = count === 0;
  const content = (
    <>
      <span className="icon-tile icon-tile-lg deck-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{name}</h3>
      <span className="deck-count">
        {empty ? (emptyText ?? t("decks.empty")) : t("decks.cards", { count })}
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
  const { targetLanguage, baseLanguage } = useLanguage();
  const { t, rich, languageName } = useI18n();
  const categories = useApi(`/categories?language=${targetLanguage}`, {
    cache: true,
    base: baseLanguage,
  });
  const favorites = useApi(`/favorites?language=${targetLanguage}`);
  const due = useApi(`/flashcards/due?language=${targetLanguage}`);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>{t("decks.title")}</h1>
          <p>
            {rich("decks.intro", {
              mark: <LanguageMark code={targetLanguage} size="sm" className="lang-mark-inline" />,
              language: languageName(targetLanguage, { inSentence: true }),
            })}
          </p>
        </div>
      </header>

      {categories.loading && <Loader />}
      {categories.error && <p className="alert alert-error">{categories.error}</p>}

      {categories.data && (
        <>
          <h2 className="section-title">{t("decks.yours")}</h2>
          <div className="deck-grid deck-grid-personal">
            <DeckCard
              to="/flashcards/review"
              icon="repeat"
              name={t("decks.review")}
              count={due.data?.total ?? 0}
              emptyText={t("decks.reviewEmpty")}
            />
            <DeckCard
              to="/flashcards/favorites"
              icon="star"
              name={t("decks.favorites")}
              count={favorites.data?.length ?? 0}
            />
          </div>

          <h2 className="section-title">{t("decks.topics")}</h2>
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
