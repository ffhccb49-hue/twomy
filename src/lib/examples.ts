import type { Lang } from "./types";
import { translateMany } from "./translate";

export interface Example { en: string; ru: string }

const cache = new Map<string, Promise<Example[]>>();
const L = { en: "eng", ru: "rus" } as const;

async function tatoeba(word: string, lang: Lang): Promise<Example[]> {
  const other = lang === "en" ? "ru" : "en";
  const url = `https://api.tatoeba.org/unstable/sentences?lang=${L[lang]}&q=${encodeURIComponent(word)}&trans%3Alang=${L[other]}&showtrans=matching&sort=relevance&limit=30`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("tatoeba");
  const d = await r.json();
  const list: Example[] = [];
  for (const s of d.data ?? []) {
    const trs = (s.translations ?? []).flat().filter((t: any) => t.lang === L[other]);
    const tr = trs.find((t: any) => t.is_direct) ?? trs[0];
    if (!tr) continue;
    list.push(lang === "en" ? { en: s.text, ru: tr.text } : { en: tr.text, ru: s.text });
  }
  // prefer natural, medium-length sentences
  const score = (e: Example) => Math.abs((lang === "en" ? e.en : e.ru).length - 40);
  const unique = list.filter((e, i) => list.findIndex((x) => x.en === e.en || x.ru === e.ru) === i);
  return unique.sort((a, b) => score(a) - score(b)).slice(0, 3);
}

async function dictionary(word: string): Promise<Example[]> {
  const r = await fetch(`https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word.toLowerCase())}`, {
    signal: AbortSignal.timeout(6000),
  });
  const d = await r.json();
  const walk = (senses: any[]): string[] => senses.flatMap((s) => [...(s.examples ?? []), ...walk(s.subsenses ?? [])]);
  const all = (d.entries ?? []).flatMap((e: any) => walk(e.senses ?? [])) as string[];
  const good = all.filter((s) => s.length > 15 && s.length < 110 && s.includes(" ")).slice(0, 3);
  const ru = await translateMany(good, "en", "ru");
  return good.map((en, i) => ({ en, ru: ru[i] }));
}

export function getExamples(word: string, lang: Lang, englishWord: string): Promise<Example[]> {
  const key = `${lang}:${word.toLowerCase()}:${englishWord.toLowerCase()}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const first = await tatoeba(word.toLowerCase(), lang).catch(() => []);
      if (first.length) return first;
      return dictionary(englishWord);
    })();
    p.then((r) => { if (!r.length) cache.delete(key); }, () => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}
