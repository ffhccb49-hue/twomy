import { useEffect, useState, type PointerEvent } from "react";
import { hexToHsv, hsvToHex, type HSV } from "../lib/color";

export function ColorPicker({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [hsv, setHsv] = useState<HSV>(() => hexToHsv(value));
  const [hex, setHex] = useState(value);

  useEffect(() => {
    setHex(value);
    setHsv((old) => (hsvToHex(old) === value ? old : hexToHsv(value)));
  }, [value]);

  const set = (next: HSV) => { setHsv(next); onChange(hsvToHex(next)); };

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    set({ h: hsv.h, s: clamp((e.clientX - r.left) / r.width), v: clamp(1 - (e.clientY - r.top) / r.height) });
  };

  return (
    <div className="space-y-2.5">
      <div
        className="relative h-32 cursor-crosshair touch-none rounded-xl"
        style={{ background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${hsv.h} 100% 50%))` }}
        onPointerDown={pick}
        onPointerMove={pick}
      >
        <span className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_3px_#000]" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: value }} />
      </div>
      <input type="range" min={0} max={359} value={Math.round(hsv.h)} onChange={(e) => set({ ...hsv, h: +e.target.value })} className="hue w-full" aria-label="Оттенок" />
      <div className="flex items-center gap-2 text-sm">
        <span className="h-8 w-8 shrink-0 rounded-lg border border-current/20" style={{ background: value }} />
        <input
          value={hex}
          onChange={(e) => {
            const v = e.target.value.trim();
            setHex(v);
            const m = v.match(/^#?([0-9a-f]{6})$/i);
            if (m) onChange(`#${m[1].toLowerCase()}`);
          }}
          onBlur={() => setHex(value)}
          className="w-28 rounded-lg border border-current/20 bg-transparent px-2 py-1 font-mono uppercase"
          aria-label="HEX-код цвета"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
