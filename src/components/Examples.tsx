import { useEffect, useState } from "react";
import { getExamples, type Example } from "../lib/examples";
import type { Lang } from "../lib/types";

function mark(sentence: string, word: string) {
  const stem = word.length > 4 ? word.slice(0, -1) : word;
  const safe = stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = sentence.split(new RegExp(`((?<![\\p{L}])${safe}[\\p{L}]*)`, "giu"));
  return parts.map((p, i) => (i % 2 ? <b key={i} className="font-bold">{p}</b> : p));
}

export function Examples({ en, ru, from }: { en: string; ru: string; from: Lang }) {
  const [list, setList] = useState<Example[] | null>(null);
  useEffect(() => {
    let alive = true;
    setList(null);
    getExamples(from === "en" ? en : ru, from, en)
      .then((r) => alive && setList(r))
      .catch(() => alive && setList([]));
    return () => { alive = false; };
  }, [en, ru, from]);

  if (!list) return <p className="py-1 text-sm opacity-60 animate-pulse">Ищу примеры…</p>;
  if (!list.length) return <p className="py-1 text-sm opacity-60">Для этого слова примеры не нашлись.</p>;
  return (
    <ol className="space-y-2">
      {list.map((e, i) => (
        <li key={i} className="border-l-2 border-current/25 pl-3 text-sm leading-snug">
          <p>{mark(e.en, en)}</p>
          <p className="opacity-60">{mark(e.ru, ru)}</p>
        </li>
      ))}
    </ol>
  );
}
