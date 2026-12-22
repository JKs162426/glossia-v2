import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nProvider } from "./I18nProvider";
import { useI18n } from "./i18n-context";

const auth = vi.hoisted(() => ({ user: null }));
const language = vi.hoisted(() => ({ shownBase: "en" }));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));
vi.mock("../context/language-context", () => ({ useLanguage: () => language }));

function Probe() {
  const { t, locale } = useI18n();
  return (
    <p>
      {locale}: {t("nav.dashboard")}
    </p>
  );
}

const renderProvider = () =>
  render(
    <I18nProvider>
      <Probe />
    </I18nProvider>,
  );

afterEach(() => {
  vi.unstubAllGlobals();
  auth.user = null;
  language.shownBase = "en";
});

describe("I18nProvider", () => {
  it("uses the browser's language before signing in", () => {
    vi.stubGlobal("navigator", { language: "es-MX" });
    renderProvider();
    expect(screen.getByText("es: Inicio")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("es");
  });

  it('follows "I speak" once signed in, whatever the browser says', () => {
    vi.stubGlobal("navigator", { language: "es-MX" });
    auth.user = { id: 1 };
    language.shownBase = "en";
    const { rerender } = renderProvider();
    expect(screen.getByText("en: Dashboard")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");

    // Switching "I speak" switches the interface at once.
    language.shownBase = "es";
    rerender(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByText("es: Inicio")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("es");
  });

  it("uses English for any other browser language", () => {
    vi.stubGlobal("navigator", { language: "de-DE" });
    renderProvider();
    expect(screen.getByText("en: Dashboard")).toBeInTheDocument();
  });
});
