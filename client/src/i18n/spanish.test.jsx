import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nContext, forLocale } from "./i18n-context";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ForgotPassword from "../pages/ForgotPassword";
import Sidebar from "../components/Sidebar";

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
  changeBaseLanguage: vi.fn(),
}));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));
vi.mock("../context/language-context", () => ({ useLanguage: () => language }));
vi.mock("../services/api", () => ({ default: { post: vi.fn() }, API_URL: "/api" }));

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
  });
});
