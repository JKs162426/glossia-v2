import { getLanguage } from "./languages";

export const canSpeak =
  typeof window !== "undefined" && "speechSynthesis" in window;

const synth = canSpeak ? window.speechSynthesis : null;

// ---- Voices ----
// Each device has its own voices, and browsers list them asynchronously:
// Chrome lists none at first and fires "voiceschanged" when they're ready.
let voices = synth?.getVoices?.() ?? [];
const voiceListeners = new Set();

synth?.addEventListener?.("voiceschanged", () => {
  voices = synth.getVoices();
  voiceListeners.forEach((listener) => listener());
});

export const getVoices = () => voices;

export function subscribeVoices(listener) {
  voiceListeners.add(listener);
  return () => voiceListeners.delete(listener);
}

// Resolves once the device has listed its voices, or after a second: some
// browsers never list any and still speak.
export const voicesLoaded = new Promise((resolve) => {
  if (!synth || voices.length > 0) return resolve();
  subscribeVoices(resolve);
  setTimeout(resolve, 1000);
});

const tag = (lang) => lang.replace("_", "-").toLowerCase();

// Whether the device can say words of a language, and the voice to use.
// - A voice in the exact variant (pt-BR): `voice` stays undefined and the
//   browser picks one by `lang`, as it always did.
// - Only another variant (pt-PT): that voice, or the browser might read
//   Portuguese with an English voice.
// - No voice in the language, or no text to speech: not available.
// - No voices listed at all: available, since the browser may still speak.
export function voiceFor(languageCode, list = voices) {
  if (!canSpeak) return { available: false };
  if (list.length === 0) return { available: true };
  const wanted = tag(getLanguage(languageCode).speech);
  if (list.some((v) => tag(v.lang) === wanted)) return { available: true };
  const base = wanted.split("-")[0];
  const variants = list.filter(
    // zh-HK voices speak Cantonese, not the Mandarin of the courses.
    (v) => tag(v.lang).split("-")[0] === base && tag(v.lang) !== "zh-hk",
  );
  const voice = variants.find((v) => v.default) ?? variants[0];
  return voice ? { available: true, voice } : { available: false };
}

export const canSpeakLanguage = (languageCode) => voiceFor(languageCode).available;

// ---- Speaking ----
// What is being spoken right now, so speaker icons can animate while it plays.
let speaking = { utterance: null, text: null };
const listeners = new Set();

const setSpeaking = (next) => {
  speaking = next;
  listeners.forEach((listener) => listener());
};

export const getSpokenText = () => speaking.text;

export function subscribeSpeaking(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Pronounces text with the browser's built-in text-to-speech.
export function speak(text, languageCode) {
  const { available, voice } = voiceFor(languageCode);
  if (!available || !text) return;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replace(/…/g, ""));
  utterance.lang = voice?.lang ?? getLanguage(languageCode).speech;
  if (voice) utterance.voice = voice;
  utterance.rate = 0.9;
  utterance.onstart = () => setSpeaking({ utterance, text });
  // cancel() also ends the previous utterance, sometimes after the next one
  // has started, so only the current utterance may clear the state.
  utterance.onend = utterance.onerror = () => {
    if (speaking.utterance === utterance) setSpeaking({ utterance: null, text: null });
  };
  synth.speak(utterance);
}

// ---- Auto-play on flashcards ----
// Saying each word when its card is turned over, on unless the learner turns
// it off. Only in this browser.
const AUTO_PLAY_KEY = "glossia:auto-play";

export function getAutoPlay() {
  try {
    return localStorage.getItem(AUTO_PLAY_KEY) !== "off";
  } catch {
    return true; // storage blocked (private mode, disabled cookies)
  }
}

export function setAutoPlay(on) {
  try {
    localStorage.setItem(AUTO_PLAY_KEY, on ? "on" : "off");
  } catch {
    /* storage blocked: the choice lasts until the page is reloaded */
  }
}
