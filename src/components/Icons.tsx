import type { ReactNode } from "react";

const I = ({ children, size = 18, fill = "none" }: { children: ReactNode; size?: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const Swap = () => <I><path d="M7 8h13l-3.5-3.5M17 16H4l3.5 3.5" /></I>;
export const Speaker = ({ size = 16 }) => <I size={size}><path d="M11 5 6 9H3v6h3l5 4V5zM15.5 8.8a4.5 4.5 0 0 1 0 6.4M18.5 6a8.5 8.5 0 0 1 0 12" /></I>;
export const Star = ({ on = false, size = 18 }) => <I size={size} fill={on ? "#f5b301" : "none"}><path stroke={on ? "#d99a00" : "currentColor"} d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8L12 3z" /></I>;
export const Clock = () => <I><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></I>;
export const Palette = () => <I><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.4.2-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10z" /><circle cx="7.5" cy="11" r="1" /><circle cx="11" cy="7.5" r="1" /><circle cx="15.5" cy="8.5" r="1" /></I>;
export const Close = ({ size = 18 }) => <I size={size}><path d="M6 6l12 12M18 6 6 18" /></I>;
export const Copy = () => <I size={16}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></I>;
export const Check = () => <I size={16}><path d="m5 12 5 5 9-10" /></I>;
export const Chevron = ({ open = false }) => <span className={`inline-flex transition-transform ${open ? "rotate-180" : ""}`}><I size={15}><path d="m6 9 6 6 6-6" /></I></span>;
export const Trash = () => <I size={15}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></I>;
export const Plus = () => <I size={16}><path d="M12 5v14M5 12h14" /></I>;

export function Logo({ size = 36, on }: { size?: number; on: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="drop-shadow-md">
      <rect x="4" y="4" width="56" height="56" rx="13" fill="#fff" stroke="#b4bbc8" strokeWidth="1.5" />
      <rect x="19" y="12" width="26" height="40" rx="5" fill="#dfe3ea" />
      <rect x="21.5" y={on ? 14.5 : 26.5} width="21" height="23" rx="3.5" fill="#fff" stroke="#c3c9d4" strokeWidth="1.5" style={{ transition: "y .25s" }} />
    </svg>
  );
}
