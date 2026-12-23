import { describe, it, expect } from "vitest";
import { MESSAGES as SERVER_MESSAGES } from "../../../server/src/config/messages.js";
import apiEs from "./messages/api-es";
import { serverText } from "./translate";

const placeholders = (text) => text.match(/\{\w+\}/g)?.sort() ?? [];

describe("the API messages in Spanish", () => {
  it("cover every code the server has, and only those", () => {
    expect(Object.keys(apiEs).sort()).toEqual(Object.keys(SERVER_MESSAGES).sort());
  });

  it.each(Object.keys(SERVER_MESSAGES))("%s has the server's placeholders", (code) => {
    expect(placeholders(apiEs[code] ?? "")).toEqual(placeholders(SERVER_MESSAGES[code]));
  });

  it("have no empty messages", () => {
    for (const [code, text] of Object.entries(apiEs)) expect(text.trim(), code).not.toBe("");
  });
});

describe("serverText", () => {
  const answer = { code: "login_failed", message: "Invalid email or password" };

  it("translates the code in Spanish", () => {
    expect(serverText("es", answer, "fallback")).toBe(
      "El correo o la contraseña no son correctos.",
    );
  });

  it("shows the server's own text in English", () => {
    expect(serverText("en", answer, "fallback")).toBe("Invalid email or password");
  });

  it("fills the params, writing numbers the locale's way", () => {
    const limit = {
      code: "iris_daily_limit",
      message: "You've asked Iris 1000 questions today. Come back tomorrow for more.",
      params: { limit: 1000 },
    };
    expect(serverText("es", limit)).toBe(
      "Hoy le hiciste 1000 preguntas a Iris. Vuelve mañana para hacer más.",
    );
    expect(serverText("es", { ...limit, params: { limit: 1500 } })).toContain("1500");
  });

  it("shows the server's text for a code without a translation, or no code", () => {
    expect(serverText("es", { code: "something_new", message: "New text" })).toBe("New text");
    expect(serverText("es", { message: "Old text" })).toBe("Old text");
  });

  it("uses the fallback without a message: no answer, or a proxy's error page", () => {
    expect(serverText("es", undefined, "Sin conexión")).toBe("Sin conexión");
    expect(serverText("es", "<html>Bad gateway</html>", "Sin conexión")).toBe("Sin conexión");
    expect(serverText("es", { message: "" }, "Sin conexión")).toBe("Sin conexión");
  });
});
