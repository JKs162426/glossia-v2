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
  const { isAvailable, loadAvailability } = useLanguage();
  return (
    <>
      <p>{isAvailable("ja") ? "ja available" : "ja coming soon"}</p>
      <button onClick={loadAvailability}>Open the selector</button>
    </>
  );
}

const renderProvider = () =>
  render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>,
  );
const openSelector = () => fireEvent.click(screen.getByRole("button"));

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
