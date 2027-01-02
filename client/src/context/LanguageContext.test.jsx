import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "./LanguageContext";
import { useLanguage } from "./language-context";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), patch: vi.fn() }));
vi.mock("../services/api", () => ({ default: api }));
const auth = vi.hoisted(() => ({ user: null, setUser: vi.fn() }));
vi.mock("./auth-context", () => ({ useAuth: () => auth }));

// Shows whether Japanese can be picked; the button does what opening the
// language selector does.
function Probe() {
  const { isAvailable, loadAvailability, changeLanguage } = useLanguage();
  return (
    <>
      <p>{isAvailable("ja") ? "ja available" : "ja coming soon"}</p>
      <button onClick={loadAvailability}>Open the selector</button>
      <button onClick={() => changeLanguage("de")}>German</button>
      <button onClick={() => changeLanguage("it")}>Italian</button>
    </>
  );
}

const renderProvider = () =>
  render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>,
  );
const openSelector = () =>
  fireEvent.click(screen.getByRole("button", { name: "Open the selector" }));

const JAPANESE_SOON = {
  data: {
    languages: [
      { code: "fr", available: true },
      { code: "ja", available: false },
    ],
  },
};

beforeEach(() => {
  api.get.mockReset();
  auth.user = { id: 1, target_language: "fr" };
});

describe("<LanguageProvider> available languages", () => {
  it("asks the server when the selector first opens, and only once", async () => {
    let answer;
    api.get.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    renderProvider();
    expect(api.get).not.toHaveBeenCalled();

    openSelector();
    openSelector();
    expect(api.get).toHaveBeenCalledExactlyOnceWith("/learn/languages");
    // Until the answer comes, every language counts as available.
    expect(screen.getByText("ja available")).toBeInTheDocument();

    await act(async () => answer(JAPANESE_SOON));
    expect(screen.getByText("ja coming soon")).toBeInTheDocument();
  });

  it("keeps every language available if the request fails, and asks again next time", async () => {
    api.get.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(JAPANESE_SOON);
    renderProvider();
    openSelector();
    await act(async () => {});
    expect(screen.getByText("ja available")).toBeInTheDocument();

    openSelector();
    await act(async () => {});
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(screen.getByText("ja coming soon")).toBeInTheDocument();
  });

  it("doesn't ask while signed out", () => {
    auth.user = null;
    renderProvider();
    openSelector();
    expect(api.get).not.toHaveBeenCalled();
  });
});

describe("<LanguageProvider> changing the language", () => {
  // setUser as the real provider has it: every change renders again.
  const renderWithState = () => {
    const view = renderProvider();
    auth.setUser.mockImplementation((update) => {
      auth.user = update(auth.user);
      view.rerender(
        <LanguageProvider>
          <Probe />
        </LanguageProvider>,
      );
    });
  };

  it("goes back to the previous language when saving fails", async () => {
    api.put.mockRejectedValueOnce(new Error("offline"));
    renderWithState();
    await act(async () => fireEvent.click(screen.getByText("German")));
    expect(auth.user.target_language).toBe("fr");
  });

  it("keeps a newer choice when an older one fails late", async () => {
    let fail;
    api.put
      .mockReturnValueOnce(new Promise((_, reject) => (fail = reject)))
      .mockResolvedValueOnce({});
    renderWithState();
    await act(async () => fireEvent.click(screen.getByText("German")));
    await act(async () => fireEvent.click(screen.getByText("Italian")));
    await act(async () => fail(new Error("offline")));
    expect(auth.user.target_language).toBe("it");
  });
});
