import type { AltGroup, Lang, Result } from "./types";

const HOSTS = [
  "https://clients5.google.com/translate_a",
  "https://translate.googleapis.com/translate_a",
];
const CLIENT: Record<string, string> = { [HOSTS[0]]: "dict-chrome-ex", [HOSTS[1]]: "gtx" };

async function getJson(url: string, timeout = 9000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

async function myMemory(q: string, from: Lang, to: Lang): Promise<string> {
  const d = await getJson(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${from}|${to}`);
  const out: string = d?.responseData?.translatedText ?? "";
  if (Number(d?.responseStatus) !== 200 || !out || out.startsWith("MYMEMORY WARNING")) throw new Error("limit");
  return out;
}

/** Splits long text into small pieces so each fits into one request. */
function chunk(line: string, max: number): string[] {
  if (line.length <= max) return [line];
  const parts = line.match(/[^.!?…;]+[.!?…;]*\s*/g) ?? [line];
  const out: string[] = [];
  let cur = "";
  for (let p of parts) {
    if (cur && cur.length + p.length > max) { out.push(cur); cur = ""; }
    while (p.length > max) {
      const cut = p.lastIndexOf(" ", max);
      const at = cut > 0 ? cut : max;
      out.push(p.slice(0, at));
      p = p.slice(at);
    }
    cur += p;
  }
  if (cur) out.push(cur);
  return out;
}

async function translatePiece(q: string, from: Lang, to: Lang): Promise<string> {
  for (const host of HOSTS) {
    try {
      const d = await getJson(`${host}/single?client=${CLIENT[host]}&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(q)}`);
      const out = (d?.[0] ?? []).map((s: any[]) => s?.[0] ?? "").join("");
      if (out.trim()) return out;
    } catch { /* try next provider */ }
  }
  const small = chunk(q, 450);
  return (await Promise.all(small.map((s) => myMemory(s, from, to)))).join(" ");
}

export async function translateText(text: string, from: Lang, to: Lang): Promise<string> {
  const lines = text.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (!line.trim()) { out.push(""); continue; }
    const pieces: string[] = [];
    for (const c of chunk(line, 900)) pieces.push((await translatePiece(c, from, to)).trim());
    out.push(pieces.join(" "));
  }
  return out.join("\n");
}

async function translateWord(q: string, from: Lang, to: Lang): Promise<{ translation: string; alts: AltGroup[] }> {
  for (const host of HOSTS) {
    try {
      const d = await getJson(`${host}/single?client=${CLIENT[host]}&sl=${from}&tl=${to}&dt=t&dt=bd&q=${encodeURIComponent(q)}`);
      const translation: string = (d?.[0] ?? []).map((s: any[]) => s?.[0] ?? "").join("").trim();
      if (!translation) continue;
      const alts: AltGroup[] = (Array.isArray(d?.[1]) ? d[1] : []).slice(0, 3).map((g: any[]) => ({
        pos: String(g[0] ?? ""),
        words: ((g[1] ?? []) as string[]).slice(0, 5),
      }));
      return { translation, alts };
    } catch { /* next */ }
  }
  return { translation: (await myMemory(q, from, to)).trim(), alts: [] };
}

/** Translate a list of separate words in one go. */
export async function translateMany(words: string[], from: Lang, to: Lang): Promise<string[]> {
  if (!words.length) return [];
  for (const host of HOSTS) {
    try {
      const qs = words.map((w) => `q=${encodeURIComponent(w)}`).join("&");
      const d = await getJson(`${host}/t?client=${CLIENT[host]}&sl=${from}&tl=${to}&${qs}`);
      const arr = (Array.isArray(d) ? d : [d]).map((x: any) => String(Array.isArray(x) ? x[0] : x));
      if (arr.length === words.length) return arr;
    } catch { /* next */ }
  }
  return Promise.all(words.map((w) => myMemory(w, from, to).catch(() => "—")));
}

export const isWordLike = (t: string) =>
  /^[\p{L}\p{M}'’-]+( [\p{L}\p{M}'’-]+)?$/u.test(t.trim()) && t.trim().length <= 40;

export async function translate(text: string, from: Lang, to: Lang): Promise<Result> {
  const clean = text.trim();
  if (isWordLike(clean)) {
    const q = clean === clean.toUpperCase() && clean.length > 1 ? clean.toLowerCase() : clean;
    const r = await translateWord(q, from, to);
    return { text: clean, from, to, isWord: true, ...r };
  }
  return { text: clean, from, to, isWord: false, alts: [], translation: await translateText(clean, from, to) };
}
