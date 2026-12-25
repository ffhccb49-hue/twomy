let ranks: Promise<Map<string, number>> | null = null;

function loadRanks() {
  ranks ??= fetch(`${import.meta.env.BASE_URL}common.txt`)
    .then((r) => r.text())
    .then((t) => new Map(t.split(/\r?\n/).map((w, i) => [w, i] as const)))
    .catch(() => new Map<string, number>());
  return ranks;
}

function lemma(w: string, r: Map<string, number>): string {
  const tries: [RegExp, string][] = [
    [/ies$/, "y"], [/ied$/, "y"], [/(ch|sh|ss|x)es$/, "$1"], [/s$/, ""],
    [/([b-df-hj-np-tv-z])\1(ing|ed)$/, "$1"], [/ing$/, ""], [/ing$/, "e"], [/ed$/, ""], [/ed$/, "e"], [/ly$/, ""],
  ];
  const own = r.get(w) ?? Infinity;
  if (own < 2500) return w;
  for (const [re, to] of tries) {
    if (!re.test(w)) continue;
    const c = w.replace(re, to);
    if (c.length > 2 && (r.get(c) ?? Infinity) < own) return c;
  }
  return w;
}

/** Picks the rarest English words of a text. */
export async function hardWords(english: string): Promise<string[]> {
  const r = await loadRanks();
  const tokens = english.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? [];
  const scored = new Map<string, number>();
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/['’]/.test(tok)) continue;
    const low = tok.toLowerCase();
    // skip probable proper names (capitalised and unknown)
    if (tok[0] !== low[0] && !r.has(low) && i > 0) continue;
    const w = lemma(low, r);
    if (w.length < 4) continue;
    const rank = r.get(w) ?? 12000;
    if (rank < 1800 && w.length < 10) continue;
    if (rank < 800) continue;
    scored.set(w, rank + w.length * 300);
  }
  const limit = Math.min(12, Math.max(3, Math.round(tokens.length / 12)));
  const top = new Set([...scored].sort((a, b) => b[1] - a[1]).slice(0, limit).map((x) => x[0]));
  return [...scored.keys()].filter((w) => top.has(w)); // keep text order
}
