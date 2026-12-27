import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import LanguageSelector from "./LanguageSelector";

// Japanese pretends to be missing content.
const language = vi.hoisted(() => ({
  targetLanguage: "fr",
  changeLanguage: vi.fn(),
  isAvailable: (code) => code !== "ja",
  loadAvailability: vi.fn(),
}));
vi.mock("../context/language-context", () => ({ useLanguage: () => language }));

const open = () => {
  render(<LanguageSelector />);
  fireEvent.click(screen.getByRole("button", { name: /^Fr French/ }));
};

beforeEach(() => {
  language.targetLanguage = "fr";
  language.changeLanguage.mockReset();
  language.loadAvailability.mockReset();
});

describe("<LanguageSelector> languages that are coming soon", () => {
  it("asks which languages are available when it opens", () => {
    render(<LanguageSelector />);
    expect(language.loadAvailability).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Fr French/ }));
    expect(language.loadAvailability).toHaveBeenCalledOnce();
  });

  it("lists them as Coming soon, and picking one does nothing", () => {
    open();
    const japanese = screen.getByRole("option", { name: "Japanese Coming soon" });
    expect(japanese).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(japanese);
    expect(language.changeLanguage).not.toHaveBeenCalled();
    // The list stays open, so the learner can pick another one.
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("still lets the learner pick any other language", () => {
    open();
    const german = screen.getByRole("option", { name: "German" });
    expect(german).not.toHaveAttribute("aria-disabled");
    fireEvent.click(german);
    expect(language.changeLanguage).toHaveBeenCalledWith("de");
  });

  it("shows a learner still in one where they are, and lets them leave", () => {
    language.targetLanguage = "ja";
    render(<LanguageSelector />);
    fireEvent.click(screen.getByRole("button", { name: /^あ Japanese/ }));
    expect(screen.getByRole("option", { name: "Japanese Coming soon" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(screen.getByRole("option", { name: "Spanish" }));
    expect(language.changeLanguage).toHaveBeenCalledWith("es");
  });
});
