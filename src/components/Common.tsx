import { useState } from "react";
import { speak, type Accent } from "../lib/speech";
import { Speaker } from "./Icons";

export function SpeakButton({ text, lang, label }: { text: string; lang: Accent; label?: string }) {
  const [state, setState] = useState<"idle" | "play" | "fail">("idle");
  const names = { "en-US": "американский вариант", "en-GB": "британский вариант", "ru-RU": "по-русски" };
  return (
    <button
      type="button"
      className={`chip ${state === "play" ? "chip-on" : ""}`}
      title={state === "fail" ? "Не удалось воспроизвести звук" : `Послушать: ${names[lang]}`}
      aria-label={`Послушать «${text.slice(0, 40)}»: ${names[lang]}`}
      onClick={async () => {
        setState("play");
        setState((await speak(text, lang)) ? "idle" : "fail");
      }}
    >
      <Speaker size={14} />
      {label && <span>{label}</span>}
      {state === "fail" && <span aria-live="polite">— нет звука</span>}
    </button>
  );
}

/** US and UK transcription, each with its own play button. */
export function Pronunciation({ word, us, uk, loading }: { word: string; us: string; uk: string; loading: boolean }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1.5">
      {([["US", "en-US", us], ["UK", "en-GB", uk]] as const).map(([tag, lang, ipa]) => (
        <div key={tag} className="flex items-center gap-2">
          <SpeakButton text={word} lang={lang} label={tag} />
          <span className="ipa text-[15px] opacity-75">{loading ? "…" : ipa ? `/${ipa}/` : "—"}</span>
        </div>
      ))}
    </div>
  );
}
