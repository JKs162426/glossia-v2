import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import api from "../services/api";
import Iris from "./Iris";

// What the API answers for each path (see useApi below).
let responses = {};

vi.mock("../hooks/useApi", () => ({
  useApi: (path) => ({ loading: false, error: null, data: responses[path] }),
}));
vi.mock("../context/language-context", () => ({ useLanguage: () => ({ targetLanguage: "fr" }) }));
vi.mock("../services/api", () => ({ default: { post: vi.fn(), delete: vi.fn() } }));

const lesson = {
  id: "a1-u1-l1",
  title: "Hello!",
  words: [
    { term: "bonjour", meaning: "hello" },
    { term: "merci", meaning: "thank you" },
  ],
};

const page = (overrides = {}) => ({
  available: true,
  messages: [],
  lesson: null,
  remaining: 30,
  ...overrides,
});

const answer = (text, word = null) => ({
  data: { message: { id: 99, role: "model", text, word }, remaining: 29 },
});

const renderIris = (url = "/iris") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Iris />
    </MemoryRouter>,
  );

const log = () => screen.getByRole("log", { name: "Conversation with Iris" });
const input = () => screen.getByRole("textbox", { name: "Message to Iris" });

beforeEach(() => {
  responses = {};
  api.post.mockReset();
  api.delete.mockReset().mockResolvedValue({});
});

describe("Iris", () => {
  it("says she isn't available yet without a Gemini key", () => {
    responses["/iris?language=fr"] = page({ available: false });
    renderIris();
    expect(screen.getByRole("heading", { name: "Meet Iris" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("greets the learner and offers questions before the first lesson", () => {
    responses["/iris?language=fr"] = page();
    renderIris();
    expect(within(log()).getByText(/Hi! I'm Iris. Ask me about any French word/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "How do I say hello in French?" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear chat" })).not.toBeInTheDocument();
  });

  it("shows the conversation so far, the learner on one side and Iris on the other", () => {
    responses["/iris?language=fr"] = page({
      messages: [
        { id: 1, role: "user", text: "What's merci?" },
        { id: 2, role: "model", text: "It means thank you.", word: null },
      ],
    });
    renderIris();
    expect(within(log()).getByText("What's merci?")).toHaveClass("iris-bubble-user");
    expect(within(log()).getByText("It means thank you.").closest(".iris-bubble")).toHaveClass(
      "iris-bubble-model",
    );
  });

  it("asks about the lesson the learner came from, with one tap", async () => {
    responses["/iris?language=fr&lesson=a1-u1-l1"] = page({ lesson });
    let reply;
    api.post.mockReturnValue(new Promise((resolve) => (reply = resolve)));
    renderIris("/iris?lesson=a1-u1-l1");

    expect(screen.getByText(/Talking about your lesson “Hello!”/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Use “merci” in a sentence" }));

    expect(api.post).toHaveBeenCalledWith(
      "/iris/messages",
      { language: "fr", text: "Use “merci” in a sentence", lessonId: "a1-u1-l1" },
      { timeout: 30000 },
    );
    // The question shows at once, and Iris is "writing" until she answers.
    expect(within(log()).getByText("Use “merci” in a sentence")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Iris is writing…");
    expect(screen.queryByRole("button", { name: /Explain/ })).not.toBeInTheDocument();

    reply(answer("Merci beaucoup ! = Thank you very much!"));
    expect(await within(log()).findByText("Merci beaucoup ! = Thank you very much!")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("fills the box to correct a phrase, and sends it with Enter", async () => {
    responses["/iris?language=fr"] = page({ lesson });
    api.post.mockResolvedValue(answer("Je suis content."));
    renderIris();

    fireEvent.click(screen.getByRole("button", { name: "Correct this: …" }));
    expect(input()).toHaveValue("Correct this: ");
    expect(input()).toHaveFocus();

    fireEvent.change(input(), { target: { value: "Correct this: je suis contente" } });
    fireEvent.keyDown(input(), { key: "Enter", shiftKey: true });
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Enter" });

    expect(api.post).toHaveBeenCalledWith(
      "/iris/messages",
      { language: "fr", text: "Correct this: je suis contente", lessonId: undefined },
      { timeout: 30000 },
    );
    expect(await within(log()).findByText("Je suis content.")).toBeInTheDocument();
    expect(input()).toHaveValue("");
  });

  it("gives the question back when Iris can't answer", async () => {
    responses["/iris?language=fr"] = page();
    api.post.mockRejectedValue({ response: { status: 503, data: { message: "Iris is busy." } } });
    renderIris();

    fireEvent.change(input(), { target: { value: "Hello?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Iris is busy.")).toBeInTheDocument();
    expect(input()).toHaveValue("Hello?");
    expect(within(log()).queryByText("Hello?")).not.toBeInTheDocument();
  });

  it("stops asking at the daily limit", async () => {
    responses["/iris?language=fr"] = page({ remaining: 1 });
    api.post.mockRejectedValue({
      response: { status: 429, data: { message: "Come back tomorrow.", remaining: 0 } },
    });
    renderIris();
    expect(screen.getByText(/1 question left today/)).toBeInTheDocument();

    fireEvent.change(input(), { target: { value: "One more" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Come back tomorrow.")).toBeInTheDocument();
    expect(input()).toBeDisabled();
    expect(screen.getByText(/0 questions left today/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /hello/ })).not.toBeInTheDocument();
  });

  it("saves the word Iris suggests to the favorites", async () => {
    responses["/iris?language=fr"] = page({
      messages: [
        { id: 1, role: "user", text: "Hello?" },
        { id: 2, role: "model", text: "Bonjour!", word: { term: "bonjour", meaning: "hello" } },
      ],
    });
    api.post.mockResolvedValue({ data: {} });
    renderIris();

    fireEvent.click(screen.getByRole("button", { name: "Save “Bonjour”" }));
    // Saved as Iris wrote it: only the screen shows the capital.
    expect(api.post).toHaveBeenCalledWith("/favorites", {
      word: "bonjour",
      translation: "hello",
      language: "fr",
    });
    expect(await screen.findByRole("link", { name: "Saved" })).toHaveAttribute("href", "/favorites");
  });

  it("counts a word that was already a favorite as saved", async () => {
    responses["/iris?language=fr"] = page({
      messages: [{ id: 2, role: "model", text: "Merci!", word: { term: "merci", meaning: "thanks" } }],
    });
    api.post.mockRejectedValue({ response: { status: 409, data: {} } });
    renderIris();

    fireEvent.click(screen.getByRole("button", { name: "Save “Merci”" }));
    expect(await screen.findByRole("link", { name: "Saved" })).toBeInTheDocument();
  });

  it("clears the conversation", async () => {
    responses["/iris?language=fr"] = page({
      messages: [{ id: 1, role: "user", text: "Hello?" }],
    });
    renderIris();

    fireEvent.click(screen.getByRole("button", { name: "Clear chat" }));
    expect(within(log()).queryByText("Hello?")).not.toBeInTheDocument();
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/iris/messages?language=fr"));
  });
});

describe("Iris's answers are untrusted text", () => {
  it("shows HTML from the model as text, without making any element", () => {
    const sneaky = '<img src=x onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">click</a>';
    responses["/iris?language=fr"] = page({
      messages: [
        { id: 1, role: "user", text: "<b>bold?</b>" },
        { id: 2, role: "model", text: sneaky, word: { term: "<i>mot</i>", meaning: "**word**" } },
      ],
    });
    const { container } = renderIris();

    expect(within(log()).getByText(sneaky)).toBeInTheDocument();
    expect(within(log()).getByText("<b>bold?</b>")).toBeInTheDocument();
    // Shown with its first letter capitalized, like every word.
    expect(within(log()).getByText("<I>mot</i>")).toBeInTheDocument();
    expect(container.querySelector("img, script, b, i, a[href^='javascript']")).toBeNull();
  });

  it("explains a burst and gives the question back to send later", async () => {
    responses["/iris?language=fr"] = page();
    api.post.mockRejectedValue({
      response: {
        status: 429,
        data: { message: "Wait a moment before asking Iris again.", code: "iris_too_fast", remaining: 28 },
      },
    });
    renderIris();

    fireEvent.change(input(), { target: { value: "Again?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText("Wait a moment before asking Iris again.")).toBeInTheDocument();
    expect(input()).toHaveValue("Again?");
    expect(input()).not.toBeDisabled();
  });

  it("stops asking when the whole app's limit is reached", async () => {
    responses["/iris?language=fr"] = page();
    api.post.mockRejectedValue({
      response: {
        status: 429,
        data: {
          message: "Iris has answered all the questions she can for today. Come back tomorrow.",
          code: "iris_project_limit",
          remaining: 0,
        },
      },
    });
    renderIris();

    fireEvent.change(input(), { target: { value: "Hello?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByText(/answered all the questions she can/)).toBeInTheDocument();
    expect(input()).toBeDisabled();
  });
});
