export type Accent = "en-US" | "en-GB" | "ru-RU";

const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
let voices: SpeechSynthesisVoice[] = synth?.getVoices() ?? [];
synth?.addEventListener?.("voiceschanged", () => { voices = synth.getVoices(); });

let audio: HTMLAudioElement | null = null;

const norm = (l: string) => l.replace("_", "-").toLowerCase();

function findVoice(lang: Accent) {
  if (!voices.length) voices = synth?.getVoices() ?? [];
  const list = voices.filter((v) => norm(v.lang) === lang.toLowerCase());
  return list.find((v) => /natural|google|premium|enhanced/i.test(v.name)) ?? list[0];
}

function viaSynth(text: string, lang: Accent, voice?: SpeechSynthesisVoice) {
  return new Promise<boolean>((resolve) => {
    if (!synth) return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.onend = () => resolve(true);
    u.onerror = (e) => resolve(e.error === "interrupted" || e.error === "canceled");
    synth.speak(u);
  });
}

function viaNetwork(text: string, lang: Accent) {
  return new Promise<boolean>((resolve) => {
    const tl = lang === "ru-RU" ? "ru" : lang;
    audio = new Audio(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(text)}`);
    audio.onended = () => resolve(true);
    audio.onpause = () => resolve(true);
    audio.onerror = () => resolve(false);
    audio.play().catch(() => resolve(false));
  });
}

export function stopSpeech() {
  synth?.cancel();
  audio?.pause();
  audio = null;
}

/** Uses a device voice with the exact accent; otherwise an online voice. */
export async function speak(text: string, lang: Accent): Promise<boolean> {
  stopSpeech();
  const voice = findVoice(lang);
  if (voice) return viaSynth(text, lang, voice);
  if (text.length <= 190 && (await viaNetwork(text, lang))) return true;
  // long texts or no network voice: let the browser choose
  return viaSynth(text, lang);
}
