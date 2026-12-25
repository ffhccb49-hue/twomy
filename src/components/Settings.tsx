import { useState } from "react";
import type { Theme } from "../lib/types";
import { ColorPicker } from "./ColorPicker";
import { Plus, Trash } from "./Icons";

export const FONTS = ["Manrope", "Inter", "Roboto", "Open Sans", "Montserrat", "Nunito", "Rubik", "Comfortaa", "PT Serif", "Lora", "Playfair Display", "Caveat", "JetBrains Mono"];

export const DEFAULT_THEME: Theme = { colors: ["#ffc9b5", "#b9ccff", "#b6ecd9", "#e9c2f4"], speed: 4, font: "Manrope", ink: "#1c2236" };

const PRESETS: { name: string; colors: string[]; ink: string }[] = [
  { name: "Рассвет", colors: DEFAULT_THEME.colors, ink: DEFAULT_THEME.ink },
  { name: "Океан", colors: ["#8fd3f4", "#84fab0", "#a6c1ee", "#c2e9fb"], ink: "#0c2a3a" },
  { name: "Ночь", colors: ["#141a3a", "#3b1d5e", "#0d4a56", "#1b1030"], ink: "#eef0ff" },
  { name: "Закат", colors: ["#ff7e5f", "#feb47b", "#d76d9a", "#7b5ea7"], ink: "#2a0f22" },
  { name: "Лес", colors: ["#134e3a", "#3f6b2a", "#0b3b47", "#6a5a1f"], ink: "#f3f7e8" },
];

export function Settings({ theme, onChange }: { theme: Theme; onChange: (t: Theme) => void }) {
  const [active, setActive] = useState(0);
  const idx = Math.min(active, theme.colors.length - 1);
  const set = (p: Partial<Theme>) => onChange({ ...theme, ...p });

  return (
    <div className="space-y-6">
      <section>
        <h3 className="label">Готовые темы</h3>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.name} className="chip" onClick={() => set({ colors: p.colors, ink: p.ink })}>
              <span className="h-3.5 w-3.5 rounded-full" style={{ background: `conic-gradient(${[...p.colors, p.colors[0]].join()})` }} />
              {p.name}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="label">Цвета фона</h3>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {theme.colors.map((c, i) => (
            <button key={i} onClick={() => setActive(i)} aria-label={`Цвет ${i + 1}`} aria-pressed={i === idx}
              className={`h-9 w-9 rounded-full border-2 border-white shadow ${i === idx ? "ring-2 ring-current" : ""}`} style={{ background: c }} />
          ))}
          {theme.colors.length < 6 && (
            <button className="icon-btn border border-dashed border-current/40" title="Добавить цвет"
              onClick={() => { set({ colors: [...theme.colors, "#ffe29a"] }); setActive(theme.colors.length); }}><Plus /></button>
          )}
          {theme.colors.length > 2 && (
            <button className="icon-btn ml-auto" title="Удалить выбранный цвет"
              onClick={() => set({ colors: theme.colors.filter((_, i) => i !== idx) })}><Trash /></button>
          )}
        </div>
        <ColorPicker key={`bg${idx}`} value={theme.colors[idx]} onChange={(c) => set({ colors: theme.colors.map((x, i) => (i === idx ? c : x)) })} />
      </section>

      <section>
        <h3 className="label flex justify-between"><span>Скорость переливания</span><span>{theme.speed === 0 ? "стоп" : theme.speed}</span></h3>
        <input type="range" min={0} max={20} value={theme.speed} onChange={(e) => set({ speed: +e.target.value })} className="range w-full" aria-label="Скорость переливания" />
      </section>

      <section>
        <h3 className="label">Шрифт</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {FONTS.map((f) => (
            <button key={f} className={`chip justify-center ${theme.font === f ? "chip-on" : ""}`} style={{ fontFamily: `'${f}'` }} onClick={() => set({ font: f })}>{f}</button>
          ))}
        </div>
      </section>

      <section>
        <h3 className="label">Цвет шрифта</h3>
        <ColorPicker value={theme.ink} onChange={(ink) => set({ ink })} />
      </section>

      <button className="chip w-full justify-center" onClick={() => { onChange(DEFAULT_THEME); setActive(0); }}>Сбросить оформление</button>
    </div>
  );
}
