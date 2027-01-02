import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Lesson from "./Lesson";

const api = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../services/api", () => ({ default: api }));
vi.mock("../context/language-context", () => ({ useLanguage: () => ({ targetLanguage: "es" }) }));
vi.mock("../lib/speech", () => ({
  canSpeakLanguage: () => false,
  speak: vi.fn(),
  voicesLoaded: Promise.resolve(),
}));
vi.mock("../hooks/useCanSpeak", () => ({ useCanSpeak: () => false }));

// Opens a lesson with one exercise and answers what the server would.
const open = async (exercise) => {
  api.post.mockResolvedValueOnce({
    data: {
      id: "a1-u1-l1",
      type: "lesson",
      title: "Hello!",
      level: "A1",
      unitIcon: "chat",
      language: "es",
      baseLanguage: "en",
      attemptId: 7,
      exercises: [{ ...exercise, id: 0 }],
    },
  });
  api.post.mockResolvedValue({ data: { score: 0, stars: 1, xp: 5, newBadges: [] } });
  render(
    <MemoryRouter initialEntries={["/learn/a1-u1-l1"]}>
      <Routes>
        <Route path="/learn/:lessonId" element={<Lesson />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { level: 2 });
};
const press = (name) => act(async () => fireEvent.click(screen.getByRole("button", { name })));
const sentAnswers = () => api.post.mock.calls.at(-1)[1].answers;

beforeEach(() => api.post.mockReset());

// The server refuses a text over 255 characters or more than 40 tries
// (lessonCompleteValidators), and with it the whole lesson.
describe("<Lesson> answers the server would refuse", () => {
  it("cuts a typed answer that's too long, so the lesson can be saved", async () => {
    await open({
      type: "type",
      card: { term: "hola", meaning: "hello" },
      answer: "hola",
      synonyms: [],
    });
    const type = (value) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });
    type("x".repeat(300));
    await press("Check");
    await press("Continue");
    type("hola"); // the retry at the end
    await press("Check");
    await press("Continue");

    expect(sentAnswers()).toEqual(["x".repeat(255)]);
  });

  it("sends the first 40 tries of a match, which already has a wrong one", async () => {
    await open({
      type: "match",
      pairs: [
        { term: "hola", meaning: "hello" },
        { term: "adiós", meaning: "goodbye" },
      ],
    });
    for (let i = 0; i < 45; i++) {
      await press("Hola");
      await press("Goodbye");
    }
    for (const name of ["Hola", "Hello", "Adiós", "Goodbye"]) await press(name);
    await press("Continue");

    expect(sentAnswers()[0]).toHaveLength(40);
    expect(sentAnswers()[0]).toContainEqual(["hola", "adiós"]);
  });
});
