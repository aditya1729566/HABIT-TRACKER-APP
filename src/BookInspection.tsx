"use client";
/* eslint-disable @next/next/no-img-element -- Book covers may use Open Library URLs. */

import { useEffect, useState, type CSSProperties } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { bookProgress } from "./metrics";
import { coverIdFor, coverUrl } from "./bookCovers";
import type { Book, ReadingLog } from "./model";
import { Modal } from "./Modal";

const LEAVES = 14;

export function BookInspection({ book, logs, onClose, onLog, onEdit }: { book: Book; logs: ReadingLog[]; onClose: () => void; onLog: () => void; onEdit: () => void }) {
  const [phase, setPhase] = useState<"waiting" | "turning" | "ready">("waiting");
  const [imageFailed, setImageFailed] = useState(false);
  const coverId = coverIdFor(book);
  const percent = Math.round(bookProgress(book.currentUnit, book.totalUnits));
  const bookLogs = logs.filter((log) => log.bookId === book.id).sort((a, b) => b.at.localeCompare(a.at));
  const last = bookLogs[0];
  const remaining = Math.max(0, book.totalUnits - book.currentUnit);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setPhase(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "ready" : "turning"));
    return () => cancelAnimationFrame(frame);
  }, []);

  function replay() {
    setPhase("waiting");
    requestAnimationFrame(() => requestAnimationFrame(() => setPhase("turning")));
  }

  return <Modal title={book.title} onClose={onClose} wide className="inspection-modal">
    <div className="inspection-layout">
      <div className={`inspection-scene ${phase}`} aria-hidden="true">
        <div className="inspection-floor"/>
        <div className="inspection-book">
          <div className="inspection-hardback"/>
          <div className="inspection-left-base"/>
          <div className="inspection-right-base"/>
          <div className="inspection-gutter"/>
          {Array.from({ length: LEAVES }, (_, index) => <div key={index} className="inspection-leaf" style={{ "--leaf-index": index, "--leaf-delay": `${780 + index * 58}ms` } as CSSProperties} onAnimationEnd={index === LEAVES - 1 ? (event) => { if (event.animationName === "inspectionRiffle") setPhase("ready"); } : undefined}><div className="inspection-leaf-front"/><div className="inspection-leaf-back"/></div>)}
          <div className="inspection-front-cover"><div className="inspection-front-face">{coverId && !imageFailed ? <img src={coverUrl(coverId)} alt="" onError={() => setImageFailed(true)}/> : <div className="inspection-cover-fallback"><strong>{book.title}</strong><small>{book.author || "Unknown author"}</small></div>}</div><div className="inspection-cover-inside"/></div>
        </div>
        <div className="inspection-thumb"/>
      </div>
      <div className="inspection-profile">
        <p className="inspection-status" role="status">{phase === "ready" ? "Reading profile" : "Turning through your book…"}</p>
        {phase !== "ready" && <div className="inspection-await"><strong>Turning pages.</strong><p>Your reading progress follows.</p><span/></div>}
        {phase === "ready" && <div className="inspection-data"><h3>{book.author || "Unknown author"}</h3>
        <div className="inspection-progress"><strong>{percent}<span>%</span></strong><div><span>{book.currentUnit} of {book.totalUnits} {book.unit}</span><div className="progress-track"><span style={{ width: `${percent}%` }}/></div></div></div>
        <div className="inspection-facts"><div><span>{book.status === "finished" ? "Status" : "Remaining"}</span><strong>{book.status === "finished" ? "Finished" : `${remaining} ${book.unit}`}</strong></div><div><span>Reading updates</span><strong>{bookLogs.length}</strong></div></div>
        <div className="inspection-last"><span>Latest entry</span><p>{last ? `${new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${last.date}T12:00:00`))} · ${last.fromUnit} → ${last.toUnit} ${last.unit}` : "No reading updates recorded yet."}</p></div>
        <div className="inspection-actions"><button className="btn btn-light" onClick={onLog}>Update reading <ArrowRight size={16}/></button><button className="btn btn-outline" onClick={onEdit}>Edit book</button><button className="inspection-replay" onClick={replay} aria-label="Flip through pages again"><RotateCcw size={16}/> Replay</button></div></div>}
      </div>
    </div>
  </Modal>;
}
