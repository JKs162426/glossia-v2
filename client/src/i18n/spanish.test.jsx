import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nContext, forLocale } from "./i18n-context";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ForgotPassword from "../pages/ForgotPassword";
import Sidebar from "../components/Sidebar";
import Home from "../pages/Home";
import Badges from "../pages/Badges";
import CategorySelect from "../pages/CategorySelect";
import Learn from "../pages/Learn";
import { StreakCelebration } from "../components/StreakCelebration";
import api from "../services/api";

// The pages that already go through t(), shown in Spanish.

const auth = vi.hoisted(() => ({
  user: { id: 1, username: "ana", email: "ana@example.com" },
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));
const language = vi.hoisted(() => ({
  targetLanguage: "fr",
  shownBase: "es",
  changeLanguage: vi.fn(),
  isAvailable: (code) => code !== "ja",
  loadAvailability: vi.fn(),
  changeBaseLanguage: vi.fn(),
}));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));
vi.mock("../context/language-context", () => ({ useLanguage: () => language }));
vi.mock("../services/api", () => ({ default: { post: vi.fn() }, API_URL: "/api" }));
// What each GET answers, by path.
const responses = vi.hoisted(() => ({}));
vi.mock("../hooks/useApi", () => ({
  useApi: (path) => ({ data: responses[path], loading: false, error: null, reload: vi.fn() }),
}));

const BADGES = {
  badges: [
    {
      id: "on-fire",
      name: "On Fire",
      description: "Practice 7 days in a row.",
      icon: "flame",
      earnedAt: "2026-12-03T15:00:00Z",
    },
    {
      id: "night-owl",
      name: "Night Owl",
      description: "Finish a lesson between 11 PM and 4 AM.",
      icon: "moon",
      earnedAt: null,
    },
  ],
};
responses["/users/me/badges"] = BADGES;
responses["/stats/overview?language=fr"] = {
  streak: 3,
  totalXp: 1250,
  wordsLearned: 12,
  flashcardsReviewed: 4,
  reviewsDue: 2,
  nextLesson: {
    id: "a1-u1-l2",
    level: "A1",
    unitTitle: "First Words",
    unitIcon: "chat",
    title: "Introductions",
    type: "lesson",
  },
  levels: [{ id: "A1", title: "Beginner", completed: 1, total: 10 }],
  week: [{ day: "2026-12-24", xp: 20 }],
  recentSessions: [],
  recentFavorites: [],
  favorites: 0,
};
responses["/categories?language=fr"] = [
  { id: 1, name: "Greetings", icon: "chat", word_count: 1 },
  { id: 2, name: "Food", icon: "food", word_count: 12 },
];
responses["/favorites?language=fr"] = [];
const pathNode = (id, status) => ({
  id,
  type: "lesson",
  status,
  title: id,
  wordCount: 6,
  stars: 0,
});
responses["/learn/path?language=fr"] = {
  levels: [
    {
      id: "A1",
      title: "Beginner",
      status: "open",
      completed: 0,
      total: 1,
      units: [
        { id: "a1-u1", title: "First Words", icon: "chat", nodes: [pathNode("Hello!", "current")] },
      ],
    },
    {
      id: "A2",
      title: "Elementary",
      status: "locked",
      completed: 0,
      total: 1,
      units: [
        {
          id: "a2-u1",
          title: "Food",
          icon: "food",
          nodes: [
            {
              ...pathNode("Bread", "locked"),
              wordCount: 1,
              words: [{ term: "le pain", meaning: "el pan" }],
            },
          ],
        },
      ],
    },
    { id: "B1", title: "Intermediate", status: "coming_soon", completed: 0, total: 0, units: [] },
  ],
};
responses["/flashcards/due?language=fr"] = { total: 0 };

const inSpanish = (ui) =>
  render(
    <I18nContext.Provider value={forLocale("es")}>
      <MemoryRouter>{ui}</MemoryRouter>
    </I18nContext.Provider>,
  );

describe("in Spanish", () => {
  it("shows the login page", () => {
    inSpanish(<Login />);
    expect(screen.getByText("Tu compañero para aprender idiomas")).toBeInTheDocument();
    expect(screen.getByLabelText("Correo")).toHaveAttribute("placeholder", "tu@ejemplo.com");
    expect(screen.getByLabelText("Contraseña", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mostrar la contraseña" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continuar con Google" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Crea una" })).toHaveAttribute("href", "/register");
  });

  it("shows the sign-up page, with the password rules", () => {
    inSpanish(<Register />);
    expect(screen.getByLabelText("Nombre de usuario")).toBeInTheDocument();
    expect(screen.getByText("De 3 a 30 letras, números o guiones bajos")).toBeInTheDocument();
    for (const rule of ["8 caracteres o más", "Una letra", "Un número"]) {
      expect(screen.getByText(rule)).toBeInTheDocument();
    }
    expect(screen.getByRole("group", { name: "Hablo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear cuenta" })).toBeInTheDocument();
  });

  it("shows the forgot-password page", () => {
    inSpanish(<ForgotPassword />);
    expect(screen.getByText("Restablece tu contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar el enlace" })).toBeInTheDocument();
  });

  it("shows the menu, with language names in Spanish", () => {
    inSpanish(<Sidebar />);
    const nav = screen.getByRole("navigation", { name: "Principal" });
    for (const label of ["Inicio", "Aprender", "Iris", "Tarjetas", "Favoritos"]) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getAllByText("Francés").length).toBeGreaterThan(0);
    expect(screen.getByText("Aprendiendo")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Cerrar sesión/ }).length).toBe(2);

    // A language missing content, in the selector.
    fireEvent.click(screen.getAllByRole("button", { name: /^Fr Francés/ })[0]);
    expect(screen.getByRole("option", { name: "Japonés Próximamente" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("shows the server's errors in Spanish", async () => {
    auth.login.mockRejectedValue({
      response: {
        status: 401,
        data: { code: "login_failed", message: "Invalid email or password" },
      },
    });
    inSpanish(<Login />);
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.com" } });
    fireEvent.change(screen.getByLabelText("Contraseña", { exact: true }), {
      target: { value: "Password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El correo o la contraseña no son correctos.",
    );
  });

  it("shows the server's confirmations in Spanish", async () => {
    api.post.mockResolvedValue({
      data: {
        code: "reset_link_sent",
        message:
          "If there's an account with that email, we've sent it a link to choose a new password.",
      },
    });
    inSpanish(<ForgotPassword />);
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar el enlace" }));
    expect(
      await screen.findByText(
        "Si hay una cuenta con ese correo, le enviamos un enlace para elegir una contraseña nueva.",
      ),
    ).toBeInTheDocument();
  });

  it("shows the dashboard, with counts and language names the Spanish way", () => {
    inSpanish(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /^¡Buen(os días|as tardes|as noches), ana!$/,
    );
    expect(screen.getByText(/Estás aprendiendo/)).toHaveTextContent(
      "Estás aprendiendo Fr Francés. ¿Practicamos hoy?",
    );
    expect(screen.getByText("Tienes 2 palabras para repasar hoy.")).toBeInTheDocument();
    expect(screen.getByText("Palabras de francés aprendidas")).toBeInTheDocument();
    expect(screen.getByText("Días de racha")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Seguir aprendiendo/ })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progreso de A1" })).toBeInTheDocument();
  });

  it("shows the badges, with their names and dates in Spanish", () => {
    inSpanish(<Badges />);
    expect(screen.getByRole("heading", { name: "Insignias", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("Has ganado 1 de 2.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "En racha" })).toBeInTheDocument();
    expect(screen.getByText("Practica 7 días seguidos.")).toBeInTheDocument();
    expect(screen.getByText(/^Ganada el \d+ dic 2026$/)).toBeInTheDocument();
    expect(screen.getByText("Aún no la ganas")).toBeInTheDocument();
  });

  it("shows the decks, with one card and many", () => {
    inSpanish(<CategorySelect />);
    expect(screen.getByText(/vocabulario de/)).toHaveTextContent("vocabulario de Fr francés.");
    expect(screen.getByText("1 tarjeta")).toBeInTheDocument();
    expect(screen.getByText("12 tarjetas")).toBeInTheDocument();
    expect(screen.getByText("Nada para hoy")).toBeInTheDocument();
  });

  it("shows Learn, with its level tabs", () => {
    inSpanish(<Learn />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Aprende francés Fr");
    expect(screen.getByRole("tablist", { name: "Niveles" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "A1 0 de 1 lecciones hechas" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^Bloqueado A2/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "B1 Próximamente" })).toBeInTheDocument();
    expect(screen.getByText("Unidad 1")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hello!: empezar" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /^Bloqueado A2/ }));
    expect(
      screen.getByText(
        "Termina A1, con sus exámenes de unidad, para desbloquear A2. Esto es lo que te espera.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("1 palabra")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Palabras de Bread" })).toHaveTextContent(
      "Le pain·El pan",
    );
    expect(screen.getByRole("button", { name: "Ir a A1" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "B1 Próximamente" }));
    expect(screen.getByRole("heading", { name: "B1 llega pronto" })).toBeInTheDocument();
    expect(
      screen.getByText("Hay lecciones nuevas en camino. Mientras tanto, sigue practicando."),
    ).toBeInTheDocument();
  });

  it("celebrates the streak", () => {
    inSpanish(<StreakCelebration days={3} />);
    expect(screen.getByText(/días de racha/)).toHaveTextContent("¡3 días de racha!");
    expect(screen.getByText("Mantuviste tu racha. ¡Nos vemos mañana!")).toBeInTheDocument();
  });
});
