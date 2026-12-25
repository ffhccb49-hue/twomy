import { useEffect, useState } from "react";
import { getIpa, type Ipa } from "../lib/ipa";
import { translateMany } from "../lib/translate";
import type { Result } from "../lib/types";
import { hardWords } from "../lib/words";
import { Pronunciation, SpeakButton } from "./Common";
import { Examples } from "./Examples";
import { Check, Chevron, Copy, Star } from "./Icons";

interface Hard extends Ipa { en: string; ru: string }

interface Props {
  result: Result;
  showExamples: boolean;
  isFav: (en: string, ru: string) => boolean;
  toggleFav: (en: string, ru: string) => void;
}

export function TextResult({ result, showExamples, isFav, toggleFav }: Props) {
  const { from, to, text, translation } = result;
  const english = from === "en" ? text : translation;
  const [words, setWords] = useState<Hard[] | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await hardWords(english);
      const [ru, ipa] = await Promise.all([translateMany(list, "en", "ru"), Promise.all(list.map(getIpa))]);
      if (alive) setWords(list.map((en, i) => ({ en, ru: ru[i].toLowerCase(), ...ipa[i] })));
    })().catch(() => alive && setWords([]));
    return () => { alive = false; };
  }, [english]);

  // Alt+E / the global switch opens or closes every list of examples
  useEffect(() => {
    setOpen(new Set(showExamples ? words?.map((w) => w.en) : []));
  }, [showExamples, words]);

  const flip = (w: string) => setOpen((s) => {
    const n = new Set(s);
    if (!n.delete(w)) n.add(w);
    return n;
  });

  /** English text with the difficult words highlighted; a click jumps to the word card. */
  const marked = () =>
    english.split(/([A-Za-z]+)/).map((part, i) => {
      const low = part.toLowerCase();
      const hit = i % 2 ? words?.find((w) => low === w.en || (low.startsWith(w.en.replace(/[ey]$/, "")) && low.length - w.en.length <= 3 && low.length >= w.en.length - 1)) : undefined;
      return hit ? (
        <button key={i} className="hl" title={hit.ru} onClick={() => document.getElementById(`hw-${hit.en}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}>{part}</button>
      ) : part;
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(translation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard blocked */ }
  };

  return (
    <div className="space-y-3">
      <section className="card rise p-4 sm:p-5">
        <p className="max-h-80 overflow-auto whitespace-pre-wrap break-words text-[17px] leading-relaxed">{to === "en" ? marked() : translation}</p>
        {from === "en" && !!words?.length && (
          <p className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap break-words border-t border-current/10 pt-3 text-sm leading-relaxed opacity-80">{marked()}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-current/10 pt-3">
          {to === "ru" ? (
            <>
              <SpeakButton text={translation} lang="ru-RU" label="RU" />
              <span className="ml-2 text-xs opacity-55">оригинал:</span>
              <SpeakButton text={text} lang="en-US" label="US" />
              <SpeakButton text={text} lang="en-GB" label="UK" />
            </>
          ) : (
            <>
              <SpeakButton text={translation} lang="en-US" label="US" />
              <SpeakButton text={translation} lang="en-GB" label="UK" />
              <span className="ml-2 text-xs opacity-55">оригинал:</span>
              <SpeakButton text={text} lang="ru-RU" label="RU" />
            </>
          )}
          <button className="chip ml-auto" onClick={copy}>{copied ? <Check /> : <Copy />} {copied ? "Скопировано" : "Копировать"}</button>
        </div>
      </section>

      {(!words || words.length > 0) && (
        <section className="card rise p-4 sm:p-5">
          <div className="mb-1 flex items-baseline justify-between">
            <h3 className="text-sm font-semibold">Сложные слова {words && <span className="opacity-50">· {words.length}</span>}</h3>
            <kbd className="kbd" title="Открыть или скрыть все примеры">Alt + E</kbd>
          </div>
          {!words && <p className="animate-pulse py-2 text-sm opacity-60">Разбираю слова…</p>}
          <ul className="divide-y divide-current/10">
            {words?.map((w) => {
              const fav = isFav(w.en, w.ru);
              return (
                <li key={w.en} id={`hw-${w.en}`} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 break-words"><b className="text-lg">{w.en}</b> <span className="opacity-70">— {w.ru}</span></p>
                    <button className="icon-btn" onClick={() => toggleFav(w.en, w.ru)} aria-pressed={fav} title={fav ? "Убрать из избранного" : "Добавить в избранное"}>
                      <Star on={fav} />
                    </button>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1.5">
                    <Pronunciation word={w.en} us={w.us} uk={w.uk} loading={false} />
                    <SpeakButton text={w.ru} lang="ru-RU" label="RU" />
                  </div>
                  <button className="mt-2 flex items-center gap-1 text-xs font-semibold opacity-70 hover:opacity-100" onClick={() => flip(w.en)} aria-expanded={open.has(w.en)}>
                    Примеры <Chevron open={open.has(w.en)} />
                  </button>
                  {open.has(w.en) && <div className="mt-2"><Examples en={w.en} ru={w.ru} from="en" /></div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
