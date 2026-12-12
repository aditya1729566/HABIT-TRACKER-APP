"use client";
/* eslint-disable @next/next/no-img-element -- Open Library asks public sites to use its cover URLs directly. */

import { useRef, useState, type PointerEvent } from "react";
import { ArrowRight } from "lucide-react";
import { bookProgress } from "./metrics";
import { coverIdFor, coverUrl } from "./bookCovers";
import type { Book } from "./model";

export function BookCard({ book, onInspect, onLog, onEdit, onRemove }: { book: Book; onInspect: () => void; onLog: () => void; onEdit: () => void; onRemove: () => void }) {
  const percent = bookProgress(book.currentUnit, book.totalUnits);
  const coverId = coverIdFor(book);
  const [failedCoverId, setFailedCoverId] = useState<number | null>(null);
  const scene = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = scene.current;
    if (!target) return;
    const bounds = target.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    target.style.setProperty("--book-y", `${Math.max(-25, Math.min(25, x * 50))}deg`);
    target.style.setProperty("--book-x", `${Math.max(-12, Math.min(12, -y * 24))}deg`);
    target.style.setProperty("--light-x", `${50 + x * 55}%`);
    target.style.setProperty("--light-y", `${50 + y * 55}%`);
  }

  function resetTilt() {
    const target = scene.current;
    if (!target) return;
    target.style.removeProperty("--book-y");
    target.style.removeProperty("--book-x");
    target.style.removeProperty("--light-x");
    target.style.removeProperty("--light-y");
  }

  return <article className="book-card">
    <div className="book-stand" ref={scene} onPointerMove={tilt} onPointerLeave={resetTilt}>
      <div className="book-stage-shadow" aria-hidden="true"/>
      <button type="button" className="book-open-trigger book-object" onClick={onInspect} aria-label={`Open ${book.title} and view reading progress`}>
        <div className="book-back" aria-hidden="true"/>
        <div className="book-spine" aria-hidden="true"><span>{book.title}</span></div>
        <div className="book-pages" aria-hidden="true"/>
        <div className="book-top" aria-hidden="true"/>
        <div className="book-front">
          <div className="book-fallback"><span>Library edition</span><strong>{book.title}</strong><small>{book.author || "Unknown author"}</small></div>
          {coverId && coverId !== failedCoverId && <img src={coverUrl(coverId, "M")} alt="" loading="lazy" onError={() => setFailedCoverId(coverId)}/>}
          <span className="book-glint" aria-hidden="true"/>
        </div>
      </button>
    </div>
    <div className="book-info"><div><strong>{book.currentUnit} <span>/ {book.totalUnits} {book.unit}</span></strong><small>{book.status === "finished" ? "Finished" : `${book.totalUnits - book.currentUnit} ${book.unit} to go`}</small></div><button className="icon-control" onClick={onLog} aria-label={`Update reading progress for ${book.title}`}><ArrowRight size={19}/></button></div>
    <div className="progress-track"><span style={{ width: `${percent}%` }}/></div>
    <div className="book-actions"><button onClick={onEdit} aria-label={`Edit ${book.title}`}>Edit</button><button onClick={onRemove} aria-label={`Remove ${book.title}`}>Remove</button></div>
  </article>;
}
