"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, BookOpen, X } from "lucide-react";
import { BOOK_TARGET, booksFinishedByDeadline } from "./metrics";
import type { Book } from "./model";

export function ReadingTarget({ books }: { books: Book[] }) {
  const finished = booksFinishedByDeadline(books);
  return <section className="panel reading-target" aria-labelledby="reading-target-title">
    <div className="reading-target-copy">
      <h2 id="reading-target-title">56 books by 2027</h2>
      <p>Finish by 31 December 2027.</p>
      <div className="reading-target-number"><strong>{finished}</strong><span>/ {BOOK_TARGET}</span></div>
      <p className="reading-target-status">{finished >= BOOK_TARGET ? "Target reached." : `${BOOK_TARGET - finished} to go.`}</p>
    </div>
    <div className="reading-target-marks" role="img" aria-label={`${Math.min(finished, BOOK_TARGET)} of ${BOOK_TARGET} books finished by the end of 2027`}>
      {Array.from({ length: BOOK_TARGET }, (_, index) => <span key={index} className={index < finished ? "filled" : ""}/>)}
    </div>
  </section>;
}

export interface BookCelebrationState {
  title: string;
  finished: number;
  milestone: boolean;
  countsTowardTarget: boolean;
}

export function BookCelebration({ state, onClose }: { state: BookCelebrationState; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  const pieces = state.milestone ? 90 : 32;
  return <dialog ref={ref} className={`celebration-dialog ${state.milestone ? "milestone" : ""}`} onCancel={(event) => { event.preventDefault(); onClose(); }} aria-labelledby="celebration-title" aria-describedby="celebration-detail">
    <div className="celebration-particles" aria-hidden="true">{Array.from({ length: pieces }, (_, index) => <i key={index} style={{ left: `${(index * 43 + 7) % 100}%`, animationDelay: `${(index % 13) * 55}ms`, animationDuration: `${1.6 + (index % 7) * 0.17}s` }}/>)}</div>
    <div className="celebration-rings" aria-hidden="true"><span/><span/><span/><BookOpen size={49} strokeWidth={1.2}/></div>
    <div className="celebration-copy"><h2 id="celebration-title">{state.milestone ? "56 books. Done." : "Book finished."}</h2><p id="celebration-detail">{state.title}</p><div className="celebration-tally"><strong>{state.finished}</strong><span>/ {BOOK_TARGET} books</span></div><p className="celebration-note">{state.milestone ? "You reached your 2027 reading target." : state.countsTowardTarget ? "One more book toward 2027." : "Finished after the 2027 target date."}</p><button className="btn btn-light" autoFocus onClick={onClose}>Back to library <ArrowRight size={17}/></button></div>
    <button className="celebration-close" onClick={onClose} aria-label="Close celebration"><X size={19}/></button>
  </dialog>;
}
