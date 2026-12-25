import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Background } from "./components/Background";
import { SpeakButton } from "./components/Common";
import { Drawer } from "./components/Drawer";
import { Clock, Close, Logo, Palette, Star, Swap, Trash } from "./components/Icons";
import { DEFAULT_THEME, Settings } from "./components/Settings";
import { TextResult } from "./components/TextResult";
import { WordResult } from "./components/WordResult";
import { isLight } from "./lib/color";
import { getIpa, type Ipa } from "./lib/ipa";
import { stopSpeech } from "./lib/speech";
import { useStored } from "./lib/storage";
import { translate } from "./lib/translate";
import type { Favorite, HistoryItem, Lang, Result, Theme } from "./lib/types";

const NAMES: Record<Lang, string> = { ru: "Русский", en: "English" };
const MAX = 5000;
const favId = (en: string, ru: string) => `${en}|${ru}`.toLowerCase();

function FavRow({ f, onRemove, onOpen }: { f: Favorite; onRemove: () => void; onOpen: () => void }) {
  const [ipa, setIpa] = useState<Ipa>({ us: "", uk: "" });
  useEffect(() => { getIpa(f.en).then(setIpa); }, [f.en]);
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-2">
        <button className="min-w-0 break-words text-left hover:underline" onClick={onOpen}><b>{f.en}</b> — {f.ru}</button>
        <button className="icon-btn" onClick={onRemove} title="Убрать из избранного"><Star on size={16} /></button>
      </div>
      <p className="ipa mb-1.5 text-xs opacity-65">{ipa.us && `US /${ipa.us}/`} {ipa.uk && ` UK /${ipa.uk}/`}</p>
      <div className="flex gap-1.5">
        <SpeakButton text={f.en} lang="en-US" label="US" />
        <SpeakButton text={f.en} lang="en-GB" label="UK" />
        <SpeakButton text={f.ru} lang="ru-RU" label="RU" />
      </div>
    </li>
  );
}

export default function App() {
  const [theme, setTheme] = useStored<Theme>("switcher.theme", DEFAULT_THEME);
  const [from, setFrom] = useStored<Lang>("switcher.from", "en");
  const [history, setHistory] = useStored<HistoryItem[]>("switcher.history", []);
  const [favs, setFavs] = useStored<Favorite[]>("switcher.favs", []);
  const [showExamples, setShowExamples] = useStored("switcher.examples", true);
  const [text, setText] = useState("");
  const [result, setResult] = useState<(Result & { key: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<null | "history" | "favs" | "theme">(null);
  const request = useRef(0);
  const to: Lang = from === "en" ? "ru" : "en";

  const run = async (value: string, src: Lang) => {
    const q = value.trim();
    if (!q) return;
    const id = ++request.current;
    const dst: Lang = src === "en" ? "ru" : "en";
    stopSpeech();
    setBusy(true);
    setError("");
    try {
      const r = await translate(q, src, dst);
      if (id !== request.current) return;
      setResult({ ...r, key: id });
      setHistory((h) => [
        { id: `${Date.now()}`, text: r.text, translation: r.translation, from: src, to: dst, ts: Date.now() },
        ...h.filter((x) => !(x.text === r.text && x.from === src)),
      ].slice(0, 60));
    } catch {
      if (id === request.current) setError("Не получилось перевести. Проверьте интернет или повторите чуть позже.");
    } finally {
      if (id === request.current) setBusy(false);
    }
  };

  const reset = () => {
    request.current++;
    stopSpeech();
    setResult(null);
    setError("");
    setBusy(false);
  };

  const swap = () => {
    const next = result && result.from === from ? result.translation : text;
    setFrom(to);
    setText(next.slice(0, MAX));
    reset();
    if (next.trim()) run(next.slice(0, MAX), to);
  };

  const open = (value: string, src: Lang) => {
    setFrom(src);
    setText(value);
    setPanel(null);
    reset();
    run(value, src);
  };

  const toggleExamples = useCallback(() => setShowExamples((v) => !v), [setShowExamples]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "KeyE") { e.preventDefault(); toggleExamples(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleExamples]);

  const isFav = (en: string, ru: string) => favs.some((f) => f.id === favId(en, ru));
  const toggleFav = (en: string, ru: string) => {
    const id = favId(en, ru);
    setFavs((l) => (l.some((f) => f.id === id) ? l.filter((f) => f.id !== id) : [{ id, en, ru }, ...l]));
  };

  const cyr = (text.match(/[а-яё]/gi) ?? []).length;
  const lat = (text.match(/[a-z]/gi) ?? []).length;
  const wrongDirection = from === "en" ? cyr > lat : lat > cyr;

  const light = isLight(theme.ink);
  const style = {
    "--ink": theme.ink,
    "--font": `'${theme.font}', 'Noto Sans', sans-serif`,
    "--card": light ? "rgba(16,18,32,.52)" : "rgba(255,255,255,.68)",
    "--solid": light ? "#1a1d2e" : "#ffffff",
  } as CSSProperties;

  return (
    <div style={style} className="app min-h-screen">
      <Background colors={theme.colors} speed={theme.speed} />
      <div className="mx-auto w-full max-w-[680px] px-3 py-4 sm:py-7">
        <header className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Logo on={from === "en"} />
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Switcher</h1>
          </div>
          <nav className="card flex gap-0.5 !rounded-full p-1">
            {([["history", "История", <Clock />], ["favs", "Избранное", <Star />], ["theme", "Оформление", <Palette />]] as const).map(([k, label, icon]) => (
              <button key={k} className="nav-btn" onClick={() => setPanel(k)} title={label} aria-label={label}>
                {icon}<span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>
        </header>

        <main className="space-y-3">
          <section className="card p-2">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 pt-0.5">
              <span className="text-center text-sm font-bold">{NAMES[from]}</span>
              <button className="swap-btn" onClick={swap} title="Поменять языки местами" aria-label="Поменять языки местами">
                <span style={{ transform: `rotate(${from === "en" ? 0 : 180}deg)` }} className="flex transition-transform duration-300"><Swap /></span>
              </button>
              <span className="text-center text-sm font-bold">{NAMES[to]}</span>
            </div>

            <div className="relative mt-2">
              <textarea
                value={text}
                maxLength={MAX}
                rows={3}
                autoFocus
                onChange={(e) => { setText(e.target.value); if (!e.target.value) reset(); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); run(text, from); }
                }}
                placeholder={from === "en" ? "Введите слово или текст на английском…" : "Введите слово или текст на русском…"}
                aria-label="Текст для перевода"
                className="field-sizing block max-h-64 min-h-24 w-full resize-y rounded-xl bg-current/[.04] p-3 pr-9 text-[17px] leading-relaxed outline-none placeholder:text-current/40 focus:bg-current/[.07]"
              />
              {text && (
                <button className="icon-btn absolute right-1.5 top-1.5" onClick={() => { setText(""); reset(); }} aria-label="Очистить"><Close size={15} /></button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 px-1 pt-2">
              <span className="text-xs opacity-50">{text.length ? `${text.length} / ${MAX}` : "Enter — перевести, Shift + Enter — новая строка"}</span>
              <button className="primary" disabled={!text.trim() || busy} onClick={() => run(text, from)}>
                {busy ? "Перевожу…" : "Перевести"}
              </button>
            </div>
          </section>

          {wrongDirection && (
            <button className="card w-full px-4 py-2 text-left text-sm" onClick={() => { setFrom(to); reset(); run(text, to); }}>
              Похоже, это {from === "en" ? "русский" : "английский"} текст. <b className="underline">Переключить направление</b>
            </button>
          )}
          {error && <p role="alert" className="card px-4 py-3 text-sm">{error}</p>}

          <div aria-live="polite" className={busy ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {result && (result.isWord
              ? <WordResult key={result.key} result={result} showExamples={showExamples} toggleExamples={toggleExamples} isFav={isFav} toggleFav={toggleFav} />
              : <TextResult key={result.key} result={result} showExamples={showExamples} isFav={isFav} toggleFav={toggleFav} />)}
          </div>

          {!result && !busy && !text && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
              <span className="text-sm opacity-60">Попробуйте:</span>
              {(from === "en" ? ["schedule", "water", "The committee reluctantly postponed the ambitious project."] : ["расписание", "вода", "Комитет неохотно отложил амбициозный проект."]).map((s) => (
                <button key={s} className="chip card !rounded-full" onClick={() => open(s, from)}>{s.length > 20 ? "предложение" : s}</button>
              ))}
            </div>
          )}
        </main>
        <footer className="mt-6 text-center text-[11px] opacity-50">Перевод: Google / MyMemory · Примеры: Tatoeba (CC BY 2.0 FR) · Транскрипция: Wiktionary, ipa-dict</footer>
      </div>

      {panel === "theme" && (
        <Drawer title="Оформление" onClose={() => setPanel(null)}><Settings theme={theme} onChange={setTheme} /></Drawer>
      )}
      {panel === "history" && (
        <Drawer title="История переводов" onClose={() => setPanel(null)}>
          {!history.length ? <p className="text-sm opacity-60">Здесь появятся ваши переводы.</p> : (
            <>
              <button className="chip mb-2" onClick={() => setHistory([])}><Trash /> Очистить всё</button>
              <ul className="divide-y divide-current/10">
                {history.map((h) => (
                  <li key={h.id} className="flex items-start gap-1 py-2.5">
                    <button className="min-w-0 flex-1 text-left" onClick={() => open(h.text, h.from)}>
                      <span className="text-[11px] opacity-50">{h.from.toUpperCase()} → {h.to.toUpperCase()} · {new Date(h.ts).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                      <span className="line-clamp-2 break-words text-sm font-semibold">{h.text}</span>
                      <span className="line-clamp-2 break-words text-sm opacity-65">{h.translation}</span>
                    </button>
                    <button className="icon-btn" onClick={() => setHistory((l) => l.filter((x) => x.id !== h.id))} aria-label="Удалить из истории"><Close size={14} /></button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Drawer>
      )}
      {panel === "favs" && (
        <Drawer title="Избранные слова" onClose={() => setPanel(null)}>
          {!favs.length ? <p className="text-sm opacity-60">Нажмите на звёздочку рядом со словом, чтобы сохранить его здесь.</p> : (
            <ul className="divide-y divide-current/10">
              {favs.map((f) => <FavRow key={f.id} f={f} onRemove={() => toggleFav(f.en, f.ru)} onOpen={() => open(f.en, "en")} />)}
            </ul>
          )}
        </Drawer>
      )}
    </div>
  );
}
