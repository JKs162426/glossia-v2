import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import api from "../services/api";
import Flashcards from "./Flashcards";

// What the API answers for each path (see useApi below).
let responses = {};

vi.mock("../hooks/useApi", () => ({
  useApi: (path) => ({ loading: false, error: null, data: responses[path] }),
}));
vi.mock("../context/language-context", () => ({
  useLanguage: () => ({ targetLanguage: "es", baseLanguage: "en" }),
}));
vi.mock("../services/api", () => ({ default: { post: vi.fn() } }));

const animals = {
  category: { id: 3, name: "Animals", icon: "paw" },
  cards: [
    { id: 1, term: "Perro", meaning: "Dog", status: "due" },
    { id: 2, term: "Gato", meaning: "Cat", status: "new" },
    { id: 3, term: "Pájaro", meaning: "Bird", status: "new" },
    { id: 4, term: "Vaca", meaning: "Cow", status: "later" },
  ],
};

const renderDeck = (deckId) =>
  render(
    <MemoryRouter initialEntries={[`/flashcards/${deckId}`]}>
      <Routes>
        <Route path="/flashcards/:deckId" element={<Flashcards />} />
      </Routes>
    </MemoryRouter>,
  );

const card = () => screen.getByRole("button", { name: /Press space to reveal|^Answer:/ });
const mode = (name) => screen.getByRole("button", { name: new RegExp(`^${name}`) });

beforeEach(() => {
  responses = {};
  api.post.mockReset().mockResolvedValue({ data: { xp: 1 } });
});

describe("a topic deck", () => {
  it("starts with the cards due for review and counts each mode", () => {
    responses["/categories/3/deck?language=es"] = animals;
    renderDeck(3);

    expect(mode("Due for review")).toHaveAttribute("aria-pressed", "true");
    expect(mode("Due for review")).toHaveTextContent("1");
    expect(mode("Learn new")).toHaveTextContent("2");
    expect(mode("All cards")).toHaveTextContent("4");
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
    expect(card()).toHaveAccessibleName("Perro. Press space to reveal");
  });

  it("shows new cards in deck order", () => {
    responses["/categories/3/deck?language=es"] = animals;
    renderDeck(3);

    fireEvent.click(mode("Learn new"));

    expect(mode("Learn new")).toHaveAttribute("aria-pressed", "true");
    expect(card()).toHaveAccessibleName("Gato. Press space to reveal");
  });

  it("disables a mode with no cards and starts with new cards when nothing is due", () => {
    responses["/categories/3/deck?language=es"] = {
      ...animals,
      cards: animals.cards.filter((c) => c.status !== "due"),
    };
    renderDeck(3);

    expect(mode("Due for review")).toBeDisabled();
    expect(mode("Learn new")).toHaveAttribute("aria-pressed", "true");
  });

  it("sends each card's grade (Missed 0, Hard 3, Got it 5) with the topic", async () => {
    responses["/categories/3/deck?language=es"] = animals;
    renderDeck(3);
    fireEvent.click(mode("Learn new"));

    fireEvent.click(card());
    fireEvent.click(screen.getByRole("button", { name: /Hard/ }));
    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "ArrowLeft" });

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(api.post).toHaveBeenCalledWith("/flashcards/sessions", {
      language: "es",
      categoryId: 3,
      results: [
        { word: "Gato", quality: 3 },
        { word: "Pájaro", quality: 0 },
      ],
    });
    // Hard counts as known; only the missed card is listed to review.
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Practice missed (1)" })).toBeInTheDocument();
  });

  it("can't be graded before the card is flipped", () => {
    responses["/categories/3/deck?language=es"] = animals;
    renderDeck(3);

    for (const name of ["Missed", "Hard", "Got it"]) {
      expect(screen.getByRole("button", { name: new RegExp(name) })).toBeDisabled();
    }
  });
});

describe("the review deck", () => {
  it("practices the due cards in the order given and saves them as a review session", async () => {
    responses["/flashcards/due?language=es"] = {
      total: 2,
      cards: [
        { id: 10, term: "Perro", meaning: "Dog" },
        { id: 11, term: "Pan", meaning: "Bread" },
      ],
    };
    renderDeck("review");

    expect(screen.getByRole("heading", { name: "Due for review" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Which cards to practice" })).not.toBeInTheDocument();
    for (const term of ["Perro", "Pan"]) {
      expect(card()).toHaveAccessibleName(`${term}. Press space to reveal`);
      fireEvent.keyDown(window, { key: " " });
      fireEvent.keyDown(window, { key: "ArrowRight" });
    }

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(api.post.mock.calls[0][1]).toEqual({
      language: "es",
      deck: "review",
      results: [
        { word: "Perro", quality: 5 },
        { word: "Pan", quality: 5 },
      ],
    });
  });

  it("says when nothing is due", () => {
    responses["/flashcards/due?language=es"] = { total: 0, cards: [] };
    renderDeck("review");

    expect(screen.getByText(/Nothing to review today/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Choose a deck" })).toHaveAttribute("href", "/flashcards");
  });
});

describe("the streak on the results", () => {
  const finishFavorites = () => {
    responses["/favorites?language=es"] = [{ id: 7, word: "hasta pronto", translation: "see you soon" }];
    renderDeck("favorites");
    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "3" });
  };

  it("celebrates the streak when this was the day's first practice", async () => {
    api.post.mockResolvedValue({ data: { xp: 1, newStreak: 4 } });
    finishFavorites();

    expect(await screen.findByText("4")).toBeInTheDocument();
    expect(screen.getByText(/day streak!/)).toBeInTheDocument();
  });

  it("shows no streak on the day's later sessions", async () => {
    api.post.mockResolvedValue({ data: { xp: 1, newStreak: null } });
    finishFavorites();

    expect(await screen.findByText("+1 XP")).toBeInTheDocument();
    expect(screen.queryByText(/day streak/)).not.toBeInTheDocument();
  });

  it("announces a badge the session earned", async () => {
    api.post.mockResolvedValue({
      data: {
        xp: 1,
        newStreak: null,
        newBadges: [
          { id: "on-fire", name: "On Fire", description: "Practice 7 days in a row.", icon: "flame" },
        ],
      },
    });
    finishFavorites();

    expect(await screen.findByText("You earned: On Fire!")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Practice 7 days in a row.");
  });

  it("announces nothing when no badge was earned", async () => {
    api.post.mockResolvedValue({ data: { xp: 1, newStreak: null, newBadges: [] } });
    finishFavorites();

    expect(await screen.findByText("+1 XP")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

describe("the favorites deck", () => {
  it("is saved without a topic or deck name", async () => {
    responses["/favorites?language=es"] = [{ id: 7, word: "hasta pronto", translation: "see you soon" }];
    renderDeck("favorites");

    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "3" });

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(api.post.mock.calls[0][1]).toEqual({
      language: "es",
      results: [{ word: "hasta pronto", quality: 5 }],
    });
  });
});
