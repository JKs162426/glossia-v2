import { synth, setVoices, lastUtterance } from "../test/fakeSpeech";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  canSpeakLanguage,
  getAutoPlay,
  getVoices,
  setAutoPlay,
  speak,
  voiceFor,
  voicesLoaded,
} from "./speech";

const voice = (lang, extra = {}) => ({ lang, name: `${lang} voice`, default: false, ...extra });

beforeEach(() => {
  synth.utterances = [];
});

describe("voices", () => {
  it("waits for the browser to list its voices", async () => {
    setVoices("es-ES", "ru-RU");
    await voicesLoaded;
    expect(getVoices().map((v) => v.lang)).toEqual(["es-ES", "ru-RU"]);
    expect(canSpeakLanguage("ru")).toBe(true);
    expect(canSpeakLanguage("ja")).toBe(false);
  });

  it("lets the browser pick when it has a voice in the exact variant", () => {
    expect(voiceFor("pt", [voice("pt-PT"), voice("pt-BR")])).toEqual({ available: true });
  });

  it("uses another variant of the language when there's no exact one, the default first", () => {
    const portugal = voice("pt-PT");
    expect(voiceFor("pt", [voice("en-US"), portugal])).toEqual({ available: true, voice: portugal });

    const taiwan = voice("zh-TW", { default: true });
    expect(voiceFor("zh", [voice("zh-SG"), taiwan]).voice).toBe(taiwan);
  });

  it("reads Android's underscore tags (ru_RU)", () => {
    expect(voiceFor("ru", [voice("ru_RU")])).toEqual({ available: true });
  });

  it("is not available without a voice in the language", () => {
    expect(voiceFor("ru", [voice("en-US"), voice("es-ES")])).toEqual({ available: false });
  });

  it("doesn't use a Cantonese (zh-HK) voice for Mandarin", () => {
    expect(voiceFor("zh", [voice("zh-HK")])).toEqual({ available: false });
  });

  it("is available when the browser lists no voices at all, since it may still speak", () => {
    expect(voiceFor("ru", [])).toEqual({ available: true });
  });
});

describe("speak", () => {
  it("says the word in the language, without the ellipsis of a phrase", () => {
    setVoices("es-ES");
    speak("Me llamo…", "es");
    expect(lastUtterance()).toMatchObject({ text: "Me llamo", lang: "es-ES" });
    expect(lastUtterance().voice).toBeUndefined();
  });

  it("uses the voice of another variant when it's the only one", () => {
    setVoices("pt-PT");
    speak("Obrigado", "pt");
    expect(lastUtterance()).toMatchObject({ lang: "pt-PT", voice: getVoices()[0] });
  });

  it("says nothing without a voice for the language", () => {
    setVoices("en-US");
    speak("Привет", "ru");
    expect(synth.utterances).toHaveLength(0);
  });
});

describe("auto-play on flashcards", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("is on until the learner turns it off, in this browser", () => {
    expect(getAutoPlay()).toBe(true);
    setAutoPlay(false);
    expect(getAutoPlay()).toBe(false);
    setAutoPlay(true);
    expect(getAutoPlay()).toBe(true);
  });

  it("stays on when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => setAutoPlay(false)).not.toThrow();
    expect(getAutoPlay()).toBe(true);
  });
});
