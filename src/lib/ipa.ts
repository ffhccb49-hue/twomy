export interface Ipa { us: string; uk: string }

const base = import.meta.env.BASE_URL;
const files = new Map<string, Promise<Record<string, string>>>();
const cache = new Map<string, Promise<Ipa>>();

function load(v: "us" | "uk", letter: string) {
  const key = `${v}/${letter}`;
  let p = files.get(key);
  if (!p) {
    p = fetch(`${base}ipa/${key}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    files.set(key, p);
  }
  return p;
}

const VOWEL = "aeiouɑæɒɔəɛɜɪʊʌɐ";
const ONSET = /(?:s[ptk][ɹrljw]|[pbtdkɡgfθʃv][ɹrljw]|s[ptkmnlwjf]|[mnhlszʒ]j|tʃ|dʒ|[pbtdkɡgfvθðszʃʒhmnlrɹjw])$/;

/** eSpeak-style data puts stress right before the vowel – move it to the syllable start. */
function fixStress(s: string) {
  let out = "";
  for (const ch of s) {
    if ((ch === "ˈ" || ch === "ˌ") && out && !VOWEL.includes(out.slice(-1))) {
      const m = out.match(ONSET);
      const at = m ? out.length - m[0].length : out.length;
      out = out.slice(0, at) + ch + out.slice(at);
    } else out += ch;
  }
  return out;
}

const clean = (s: string) => s.replace(/^[/[]|[/\]]$/g, "").replace(/ɫ/g, "l").replace(/ɹ/g, "r").replace(/[.͡]/g, "");

async function offline(v: "us" | "uk", word: string): Promise<string> {
  const dict = await load(v, word[0]);
  const raw = dict[word];
  if (!raw) return "";
  let s = clean(raw);
  if (v === "uk") s = fixStress(s);
  else s = s.replace(/(ˈ[^aeiouɑæɔəɛɪʊɝ]*)ə(?!ʊ)/g, "$1ʌ");
  return s;
}

async function wiktionary(word: string): Promise<Partial<Ipa>> {
  try {
    const r = await fetch(`https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}`, {
      signal: AbortSignal.timeout(4000),
    });
    const d = await r.json();
    const all: { text: string; tags?: string[] }[] = (d.entries ?? []).flatMap((e: any) => e.pronunciations ?? []);
    const phonemic = all.filter((p) => p.text?.startsWith("/"));
    const pick = (tags: string[]) => {
      for (const t of tags) {
        const hit = phonemic.find((p) => p.tags?.includes(t));
        if (hit) return clean(hit.text);
      }
      return "";
    };
    return { us: pick(["General American", "US"]), uk: pick(["Received Pronunciation", "UK"]) };
  } catch {
    return {};
  }
}

async function single(word: string): Promise<Ipa> {
  const w = word.toLowerCase().replace(/’/g, "'");
  if (!/^[a-z]/.test(w)) return { us: "", uk: "" };
  const [online, us, uk] = await Promise.all([wiktionary(w), offline("us", w), offline("uk", w)]);
  return { us: online.us || us, uk: online.uk || uk };
}

export function getIpa(phrase: string): Promise<Ipa> {
  const key = phrase.toLowerCase().trim();
  let p = cache.get(key);
  if (!p) {
    p = Promise.all(key.split(/[\s-]+/).map(single)).then((parts) => ({
      us: parts.every((x) => x.us) ? parts.map((x) => x.us).join(" ") : "",
      uk: parts.every((x) => x.uk) ? parts.map((x) => x.uk).join(" ") : "",
    }));
    cache.set(key, p);
  }
  return p;
}
