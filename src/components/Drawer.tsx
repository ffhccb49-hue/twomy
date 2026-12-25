import { useEffect, type ReactNode } from "react";
import { Close } from "./Icons";

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-20">
      <div className="absolute inset-0 bg-black/15" onClick={onClose} />
      <aside role="dialog" aria-label={title} className="drawer absolute inset-y-0 right-0 flex w-[min(340px,92vw)] flex-col shadow-2xl">
        <header className="flex items-center justify-between border-b border-current/10 px-4 py-3">
          <h2 className="font-bold">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть"><Close /></button>
        </header>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </aside>
    </div>
  );
}
