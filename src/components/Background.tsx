import { useEffect, useRef } from "react";
import { hexToRgb } from "../lib/color";

/** Soft colour fields drifting on a tiny canvas that is stretched to the screen. */
export function Background({ colors, speed }: { colors: string[]; speed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ colors, speed });
  settings.current = { colors, speed };

  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const W = (ref.current!.width = 96), H = (ref.current!.height = 96);
    let phase = 1.3, last = performance.now(), raf = 0;
    const draw = (now: number) => {
      const { colors, speed } = settings.current;
      phase += Math.min(now - last, 100) * 0.000045 * speed;
      last = now;
      // weighted blend of all colour centres for every pixel
      const pts = colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2;
        return {
          x: 0.5 + 0.42 * Math.cos(a + phase * (1 + (i % 3) * 0.23)) + 0.12 * Math.sin(phase * 1.7 + i * 2),
          y: 0.5 + 0.42 * Math.sin(a + phase * (0.8 + (i % 2) * 0.35)) + 0.12 * Math.cos(phase * 1.3 + i),
          c: hexToRgb(c),
        };
      });
      const img = ctx.createImageData(W, H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          let r = 0, g = 0, b = 0, sum = 0;
          for (const p of pts) {
            const d = (x / W - p.x) ** 2 + (y / H - p.y) ** 2 + 0.025;
            const k = 1 / (d * d);
            r += p.c[0] * k; g += p.c[1] * k; b += p.c[2] * k; sum += k;
          }
          const o = (y * W + x) * 4;
          img.data[o] = r / sum; img.data[o + 1] = g / sum; img.data[o + 2] = b / sum; img.data[o + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} aria-hidden className="fixed inset-0 -z-10 h-full w-full" />;
}
