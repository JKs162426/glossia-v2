import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";

// Gemini is never called for real: generateContent is a mock each test sets.
const generateContent = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const { default: app } = await import("../../src/app.js");
const { default: pool } = await import("../../src/config/db.js");
const { default: config } = await import("../../src/config/env.js");
const { createTestUser } = await import("./helpers.js");

const answer = (reply, word = null) => ({ text: JSON.stringify({ reply, word }) });

const ask = (user, body) =>
  request(app)
    .post("/api/iris/messages")
    .set("Cookie", user.cookie)
    .send({ language: "fr", text: "What does bonjour mean?", ...body });

const open = (user, query = {}) =>
  request(app).get("/api/iris").set("Cookie", user.cookie).query({ language: "fr", ...query });

// What the last call sent to Gemini.
const lastRequest = () => generateContent.mock.calls.at(-1)[0];

const defaults = { ...config.gemini };

beforeEach(() => {
  config.gemini.apiKey = "test-key";
  generateContent.mockReset();
  generateContent.mockResolvedValue(
    answer("Bonjour means hello. Example: Bonjour, Marie ! = Hello, Marie!", {
      term: "bonjour",
      meaning: "hello",
    }),
  );
});

afterEach(() => {
  Object.assign(config.gemini, defaults);
});

describe("Iris", () => {
  it("needs a session (401)", async () => {
    expect((await request(app).get("/api/iris?language=fr")).status).toBe(401);
    expect((await request(app).post("/api/iris/messages").send({})).status).toBe(401);
  });

  it("says she isn't available without a Gemini key, and never calls it", async () => {
    config.gemini.apiKey = undefined;
    const user = await createTestUser();

    const page = await open(user);
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({ available: false, messages: [], lesson: null });

    const res = await ask(user);
    expect(res.status).toBe(503);
    expect(res.body.message).toBe("Iris isn't available yet.");
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("answers with the target language and the lesson the learner came from in the prompt", async () => {
    const user = await createTestUser();
    const res = await ask(user, { lessonId: "a1-u1-l1" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      message: {
        role: "model",
        text: "Bonjour means hello. Example: Bonjour, Marie ! = Hello, Marie!",
        word: { term: "bonjour", meaning: "hello" },
      },
      remaining: config.gemini.dailyLimit - 1,
    });

    const sent = lastRequest();
    expect(sent.model).toBe("gemini-3.7-flash");
    expect(sent.contents).toEqual([{ role: "user", parts: [{ text: "What does bonjour mean?" }] }]);
    const prompt = sent.config.systemInstruction;
    expect(prompt).toContain("learning French");
    expect(prompt).toContain("Explain in English");
    expect(prompt).toContain('last lesson was "Hello!"');
    expect(prompt).toContain("bonjour = hello");
    expect(sent.config.responseMimeType).toBe("application/json");
  });

  it("explains in Spanish to learners of English", async () => {
    const user = await createTestUser();
    await ask(user, { language: "en", text: "¿Qué significa hello?" });
    const prompt = lastRequest().config.systemInstruction;
    expect(prompt).toContain("learning English");
    expect(prompt).toContain("Explain in Spanish");
  });

  it("talks about the lesson finished last when the learner doesn't come from one", async () => {
    const user = await createTestUser();
    await pool.query(
      `INSERT INTO lesson_progress (user_id, language, lesson_id, best_score, stars, completed_at) VALUES
       (?, 'fr', 'a1-u1-l1', 100, 3, NOW() - INTERVAL 2 DAY),
       (?, 'fr', 'a1-u1-l2', 90, 2, NOW() - INTERVAL 1 DAY),
       (?, 'es', 'a1-u2-l1', 90, 2, NOW())`,
      [user.id, user.id, user.id],
    );

    const page = await open(user);
    expect(page.body.lesson).toMatchObject({ id: "a1-u1-l2", title: "Introductions" });
    expect(page.body.lesson.words[0]).toEqual({ term: "je m'appelle…", meaning: "my name is…" });

    await ask(user);
    expect(lastRequest().config.systemInstruction).toContain('last lesson was "Introductions"');
  });

  it("has no lesson in the prompt before the first lesson", async () => {
    const user = await createTestUser();
    await ask(user);
    expect(lastRequest().config.systemInstruction).not.toContain("last lesson");
  });

  it("remembers the conversation, in each language on its own", async () => {
    const user = await createTestUser();
    await ask(user, { text: "First question" });
    generateContent.mockResolvedValueOnce(answer("Second answer"));
    await ask(user, { text: "Second question" });

    expect(lastRequest().contents).toEqual([
      { role: "user", parts: [{ text: "First question" }] },
      { role: "model", parts: [{ text: expect.stringContaining("Bonjour means hello") }] },
      { role: "user", parts: [{ text: "Second question" }] },
    ]);

    const page = await open(user);
    expect(page.body.messages.map((m) => [m.role, m.text])).toEqual([
      ["user", "First question"],
      ["model", expect.stringContaining("Bonjour means hello")],
      ["user", "Second question"],
      ["model", "Second answer"],
    ]);
    expect(page.body.messages[3].word).toBeNull();

    // Another language starts its own conversation.
    await ask(user, { language: "de", text: "Was ist hallo?" });
    expect(lastRequest().contents).toHaveLength(1);
    expect((await open(user, { language: "de" })).body.messages).toHaveLength(2);
  });

  it("keeps only the last 10 messages, starting with a question", async () => {
    const user = await createTestUser();
    for (let i = 1; i <= 6; i++) {
      generateContent.mockResolvedValueOnce(answer(`Answer ${i}`));
      expect((await ask(user, { text: `Question ${i}` })).status).toBe(201);
    }
    const { messages } = (await open(user)).body;
    expect(messages).toHaveLength(10);
    expect(messages[0]).toMatchObject({ role: "user", text: "Question 2" });
    expect(messages.at(-1)).toMatchObject({ role: "model", text: "Answer 6" });

    const [[{ count }]] = await pool.query(
      "SELECT COUNT(*) AS count FROM iris_messages WHERE user_id = ?",
      [user.id],
    );
    expect(count).toBe(10);
  });

  it("stops at the daily limit without calling Gemini", async () => {
    config.gemini.dailyLimit = 2;
    const user = await createTestUser();
    expect((await ask(user)).body.remaining).toBe(1);
    expect((await ask(user)).body.remaining).toBe(0);

    const res = await ask(user);
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      message: "You've asked Iris 2 questions today. Come back tomorrow for more.",
      remaining: 0,
    });
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect((await open(user)).body.remaining).toBe(0);
  });

  it("starts the count again each day", async () => {
    config.gemini.dailyLimit = 1;
    const user = await createTestUser();
    await pool.query(
      "INSERT INTO iris_usage (user_id, day, messages) VALUES (?, CURDATE() - INTERVAL 1 DAY, 1)",
      [user.id],
    );
    expect((await ask(user)).status).toBe(201);
  });

  it("explains when Gemini's quota is used up, and doesn't save or count the question", async () => {
    const user = await createTestUser();
    generateContent.mockRejectedValueOnce(Object.assign(new Error("Resource exhausted"), { status: 429 }));

    const res = await ask(user);
    expect(res.status).toBe(503);
    expect(res.body.message).toBe(
      "Iris is getting a lot of questions right now. Try again in a minute.",
    );
    const page = await open(user);
    expect(page.body.messages).toEqual([]);
    expect(page.body.remaining).toBe(config.gemini.dailyLimit);
  });

  it("says she couldn't answer when Gemini fails or sends nothing", async () => {
    const user = await createTestUser();
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    generateContent.mockRejectedValueOnce(Object.assign(new Error("Internal"), { status: 500 }));
    expect((await ask(user)).status).toBe(502);
    errorLog.mockRestore();

    // Blocked by a safety filter: no text at all.
    generateContent.mockResolvedValueOnce({ text: undefined });
    const blocked = await ask(user);
    expect(blocked.status).toBe(502);
    expect(blocked.body.message).toBe("Iris couldn't answer that. Try asking another way.");
    expect((await open(user)).body.messages).toEqual([]);
  });

  it("checks what the learner sends", async () => {
    const user = await createTestUser();
    const cases = [
      [{ text: "   " }, "Write a message"],
      [{ text: 42 }, "Write a message"],
      [{ text: "x".repeat(501) }, "Messages can be up to 500 characters"],
      [{ language: "xx" }, "Unsupported language"],
      [{ lessonId: "a9-u1-l1" }, "Unknown lesson"],
    ];
    for (const [body, message] of cases) {
      const res = await ask(user, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(res.body.message).toBe(message);
    }
    expect((await open(user, { lesson: "nope" })).status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("clears the conversation of one language", async () => {
    const user = await createTestUser();
    await ask(user);
    await ask(user, { language: "de" });

    const res = await request(app)
      .delete("/api/iris/messages?language=fr")
      .set("Cookie", user.cookie);
    expect(res.status).toBe(204);
    expect((await open(user)).body.messages).toEqual([]);
    expect((await open(user, { language: "de" })).body.messages).toHaveLength(2);
  });

  it("lets each learner send 10 messages a minute", async () => {
    const user = await createTestUser();
    for (let i = 0; i < 10; i++) {
      expect((await ask(user)).status).toBe(201);
    }
    const res = await ask(user);
    expect(res.status).toBe(429);
    expect(res.body.message).toBe("That's a lot of questions at once. Wait a minute and ask again.");

    // Someone else isn't held back.
    expect((await ask(await createTestUser())).status).toBe(201);
  });
});
