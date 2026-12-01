// jsdom has no text to speech. Import this file before anything that imports
// lib/speech.js (it checks for support once, at import time) to install a
// fake one: it records what is said and lets a test choose the device's voices.
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};

const handlers = new Set();

export const synth = {
  voices: [],
  utterances: [],
  cancel() {},
  speak(utterance) {
    synth.utterances.push(utterance);
  },
  getVoices: () => synth.voices,
  addEventListener(type, handler) {
    if (type === "voiceschanged") handlers.add(handler);
  },
};

window.speechSynthesis = synth;

// Gives the device these voices, as the browser does when it finishes
// listing them.
export function setVoices(...langs) {
  synth.voices = langs.map((lang) =>
    typeof lang === "string" ? { lang, name: lang, default: false } : lang,
  );
  handlers.forEach((handler) => handler());
}

export const lastUtterance = () => synth.utterances.at(-1);
