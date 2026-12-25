import { useEffect, useState } from "react";
import { getIpa } from "../lib/ipa";
import type { Result } from "../lib/types";
import { Pronunciation, SpeakButton } from "./Common";
import { Examples } from "./Examples";
import { Chevron, Star } from "./Icons";

const POS: Record<string, string> = {
  noun: "сущ.", verb: "глаг.", adjective: "прил.", adverb: "нареч.", pronoun: "мест.", preposition: "предл.",
  conjunction: "союз", interjection: "межд.", "имя существительное": "сущ.", глагол: "глаг.", "имя прилагательное": "прил.",
};

interface Props {
  result: Result;
  showExamples: boolean;
  toggleExamples: () => void;
  isFav: (en: string, ru: string) => boolean;
  toggleFav: (en: string, ru: string) => void;
}

export function WordResult({ result, showExamples, toggleExamples, isFav, toggleFav }: Props) {
  const { from, text, translation, alts } = result;
  const [chosen, setChosen] = useState(translation);
  const en = from === "en" ? text : chosen;
  const ru = from === "ru" ? text : chosen;
  const [ipa, setIpa] = useState({ us: "", uk: "", for: "" });

  useEffect(() => {
    let alive = true;
    getIpa(en).then((r) => alive && setIpa({ ...r, for: en }));
    return () => { alive = false; };
  }, [en]);

  const fav = isFav(en, ru);

  return (
    <section className="card rise p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm opacity-60 break-words">{text}</p>
          <h2 className="text-3xl font-bold leading-tight break-words">{chosen}</h2>
        </div>
        <button className="icon-btn" onClick={() => toggleFav(en, ru)} aria-pressed={fav} title={fav ? "Убрать из избранного" : "Добавить в избранное"}>
          <Star on={fav} size={22} />
        </button>
      </div>

      <div className="mt-3 space-y-2">
        <Pronunciation word={en} us={ipa.us} uk={ipa.uk} loading={ipa.for !== en} />
        <div className="flex items-center gap-2">
          <SpeakButton text={ru} lang="ru-RU" label="RU" />
          <span className="text-[15px] opacity-75">{ru}</span>
        </div>
      </div>

      {alts.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {alts.map((g) => (
            <div key={g.pos} className="flex flex-wrap items-center gap-1.5">
              <span className="w-12 text-xs italic opacity-55">{POS[g.pos] ?? g.pos}</span>
              {g.words.map((w) => (
                <button key={w} className={`chip ${w.toLowerCase() === chosen.toLowerCase() ? "chip-on" : ""}`} onClick={() => setChosen(w)}>
                  {w}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 border-t border-current/10 pt-3">
        <button className="flex w-full items-center justify-between text-sm font-semibold" onClick={toggleExamples} aria-expanded={showExamples}>
          <span className="flex items-center gap-1.5">Примеры предложений <Chevron open={showExamples} /></span>
          <kbd className="kbd">Alt + E</kbd>
        </button>
        {showExamples && <div className="mt-2.5"><Examples en={en} ru={ru} from={from} /></div>}
      </div>
    </section>
  );
}
