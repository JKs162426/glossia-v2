import { useSyncExternalStore } from "react";
import { getVoices, subscribeVoices, voiceFor } from "../lib/speech";

// Whether this device can say words of `language`, updated when the browser
// finishes listing its voices.
export function useCanSpeak(language) {
  const voices = useSyncExternalStore(subscribeVoices, getVoices);
  return voiceFor(language, voices).available;
}
