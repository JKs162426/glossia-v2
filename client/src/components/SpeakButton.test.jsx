import { synth, setVoices, lastUtterance } from "../test/fakeSpeech";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SpeakButton } from "./SpeakButton";

beforeEach(() => {
  synth.utterances = [];
});

describe("<SpeakButton>", () => {
  it("says the word in its language", () => {
    setVoices("ru-RU", "en-US");
    render(<SpeakButton text="Привет" language="ru" />);

    fireEvent.click(screen.getByRole("button", { name: "Listen to Привет" }));

    expect(lastUtterance()).toMatchObject({ text: "Привет", lang: "ru-RU" });
  });

  it("can hide the word from its name, for listening exercises", () => {
    setVoices("ru-RU");
    render(<SpeakButton text="Привет" language="ru" label="Listen" />);
    expect(screen.getByRole("button")).toHaveAccessibleName("Listen");
  });

  describe("without a voice for the language", () => {
    afterEach(() => vi.useRealTimers());

    it("stays visible and says why there's no sound, then hides the note", () => {
      vi.useFakeTimers();
      setVoices("en-US");
      render(<SpeakButton text="Привет" language="ru" />);
      const button = screen.getByRole("button", { name: "No Russian voice on this device" });
      expect(button).toHaveClass("speak-unavailable");

      fireEvent.click(button);

      expect(synth.utterances).toHaveLength(0);
      expect(screen.getByRole("status")).toHaveTextContent("No Russian voice on this device");
      act(() => vi.advanceTimersByTime(2500));
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("turns on when the browser finishes listing a voice for it", () => {
      setVoices("en-US");
      render(<SpeakButton text="Привет" language="ru" />);
      expect(screen.getByRole("button")).toHaveClass("speak-unavailable");

      act(() => setVoices("en-US", "ru-RU"));

      expect(screen.getByRole("button", { name: "Listen to Привет" })).not.toHaveClass(
        "speak-unavailable",
      );
    });
  });
});
