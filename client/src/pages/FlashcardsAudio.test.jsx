import { synth, setVoices } from "../test/fakeSpeech";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Flashcards from "./Flashcards";

// Flashcards.test.jsx covers the decks; this file, saying the words aloud.
const deck = {
  category: { id: 3, name: "Animals", icon: "paw" },
  cards: [{ id: 1, term: "Perro", meaning: "Dog", status: "due" }],
};

vi.mock("../hooks/useApi", () => ({
  useApi: () => ({ loading: false, error: null, data: deck }),
}));
vi.mock("../context/language-context", () => ({
  useLanguage: () => ({ targetLanguage: "es", baseLanguage: "en" }),
}));
vi.mock("../services/api", () => ({ default: { post: vi.fn() } }));

const renderDeck = () =>
  render(
    <MemoryRouter initialEntries={["/flashcards/3"]}>
      <Routes>
        <Route path="/flashcards/:deckId" element={<Flashcards />} />
      </Routes>
    </MemoryRouter>,
  );

const card = () => screen.getByRole("button", { name: /Press space to reveal|^Answer:/ });
const autoPlay = () => screen.getByRole("button", { name: "Say each word when its card turns over" });
const said = () => synth.utterances.map((u) => u.text);

beforeEach(() => {
  synth.utterances = [];
  localStorage.clear();
  setVoices("es-ES", "en-US");
});

describe("flashcard audio", () => {
  it("says the word when the card turns over, not when it turns back", () => {
    renderDeck();

    fireEvent.click(card());
    expect(said()).toEqual(["Perro"]);
    expect(synth.utterances[0].lang).toBe("es-ES");

    fireEvent.click(card());
    expect(said()).toEqual(["Perro"]);
  });

  it("says the word in the language being learned even when the meaning is shown first", () => {
    renderDeck();
    fireEvent.click(screen.getByTitle("Switch which side is shown first"));

    fireEvent.keyDown(window, { key: " " });

    expect(said()).toEqual(["Perro"]);
  });

  it("can be turned off, and remembers it", () => {
    const { unmount } = renderDeck();
    expect(autoPlay()).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(autoPlay());
    fireEvent.click(card());
    expect(said()).toEqual([]);

    unmount();
    renderDeck();
    expect(autoPlay()).toHaveAttribute("aria-pressed", "false");
  });

  it("still plays from the listen button with auto-play off", () => {
    renderDeck();
    fireEvent.click(autoPlay());

    fireEvent.click(screen.getByRole("button", { name: "Listen to Perro" }));

    expect(said()).toEqual(["Perro"]);
  });

  it("has no auto-play switch without a voice for the language", () => {
    setVoices("en-US");
    renderDeck();

    expect(screen.queryByRole("button", { name: /Say each word/ })).not.toBeInTheDocument();
    fireEvent.click(card());
    expect(said()).toEqual([]);
    expect(screen.getByRole("button", { name: "No Spanish voice on this device" })).toBeInTheDocument();
  });
});
