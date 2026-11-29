import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import "./Iris.css";

// What Iris will help with once she's here (Days 31-32 of the plan).
const PREVIEW = [
  { icon: "book", text: "Explain a word you just learned" },
  { icon: "chat", text: "Use it in a real sentence" },
  { icon: "check", text: "Correct the phrases you write" },
];

// Placeholder until the Iris assistant ships. It takes the translator's place.
function Iris() {
  return (
    <div className="page page-narrow iris">
      <section className="card iris-card" aria-labelledby="iris-title">
        <span className="iris-orb" aria-hidden="true">
          <Icon name="sparkles" size={40} />
        </span>
        <span className="badge iris-badge">Coming soon</span>
        <h1 id="iris-title" className="iris-title">
          Meet <span className="gradient-text">Iris</span>
        </h1>
        <p className="iris-lead">
          Your AI language assistant will be here soon to help you learn.
        </p>

        <ul className="iris-preview" aria-label="What Iris will do">
          {PREVIEW.map((item) => (
            <li key={item.text}>
              <span className="icon-tile icon-tile-sm">
                <Icon name={item.icon} size={16} />
              </span>
              {item.text}
            </li>
          ))}
        </ul>

        <p className="iris-meanwhile">In the meantime, keep practicing:</p>
        <div className="iris-actions">
          <Link to="/learn" className="btn btn-primary">
            Continue learning <Icon name="arrow-right" size={18} />
          </Link>
          <Link to="/flashcards" className="btn btn-secondary">
            Practice flashcards
          </Link>
        </div>
      </section>
    </div>
  );
}

export default Iris;
