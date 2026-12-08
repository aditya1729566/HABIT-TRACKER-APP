"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (ref.current && !ref.current.open) ref.current.showModal(); }, []);
  return <dialog ref={ref} className={`modal ${wide ? "wide" : ""}`} onClose={onClose} onCancel={onClose} aria-labelledby="modal-title"><div className="modal-heading"><div><span className="kicker">MAKE IT REAL</span><h2 id="modal-title">{title}</h2></div><button className="icon-control" onClick={onClose} aria-label="Close dialog"><X size={20}/></button></div><div className="modal-content">{children}</div></dialog>;
}
