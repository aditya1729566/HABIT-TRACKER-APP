"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";

export function DailyCelebration({ date, count, onClose }: { date: string; count: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  const day = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date(`${date}T12:00:00`));

  return <dialog ref={ref} className="daily-celebration" onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="daily-celebration-title" aria-describedby="daily-celebration-detail">
    <div className="daily-celebration-mark" aria-hidden="true"><svg viewBox="0 0 240 240"><circle className="daily-celebration-orbit" cx="120" cy="120" r="79"/><circle className="daily-celebration-ring" cx="120" cy="120" r="79" pathLength="100"/><path className="daily-celebration-check" d="M88 121l23 23 42-50"/>{Array.from({ length: 12 }, (_, index) => <line key={index} className="daily-celebration-ray" x1="120" y1="15" x2="120" y2="27" transform={`rotate(${index * 30} 120 120)`} style={{ animationDelay: `${0.25 + index * 0.055}s` }}/>)}</svg></div>
    <div className="daily-celebration-copy"><p>{day}</p><h2 id="daily-celebration-title">All done.</h2><p id="daily-celebration-detail">You finished every task you set for today.</p><div className="daily-celebration-count"><strong>{count}</strong><span>/ {count} complete</span></div><button className="btn btn-light" autoFocus onClick={onClose}>Back to today <ArrowRight size={17}/></button></div>
    <button className="daily-celebration-close" onClick={onClose} aria-label="Close daily celebration"><X size={19}/></button>
  </dialog>;
}
