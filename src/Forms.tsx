"use client";
/* eslint-disable @next/next/no-img-element -- Edition thumbnails use Open Library's public cover URLs. */

import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import type { Book, Habit, Identity } from "./model";
import { bookProgress } from "./metrics";
import { coverIdFor, coverUrl } from "./bookCovers";

export function HabitForm({ identities, selectedIdentityId, initialKind = "build", onSave }: {
  identities: Identity[];
  selectedIdentityId?: string;
  initialKind?: "build" | "limit";
  onSave: (input: Pick<Habit, "title" | "cue" | "identityId" | "minimum" | "unit" | "frequency" | "kind" | "limit" | "limitMode" | "recoveryAction">) => void;
}) {
  const [kind, setKind] = useState<"build" | "limit">(initialKind);
  const [title, setTitle] = useState("");
  const [cue, setCue] = useState("");
  const [identityId, setIdentityId] = useState(selectedIdentityId ?? identities.find((item) => item.featured && !item.archived)?.id ?? "");
  const [minimum, setMinimum] = useState(1);
  const [limit, setLimit] = useState(2);
  const [limitMode, setLimitMode] = useState<"under" | "atMost">("under");
  const [recoveryAction, setRecoveryAction] = useState("");
  const [unit, setUnit] = useState(initialKind === "limit" ? "hours" : "times");
  const [frequency, setFrequency] = useState<Habit["frequency"]>("daily");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ title, cue, identityId: identityId || undefined, minimum, unit, frequency, kind, limit: kind === "limit" ? limit : undefined, limitMode: kind === "limit" ? limitMode : undefined, recoveryAction });
  }

  return <form onSubmit={submit} className="form-stack">
    <div className="habit-kind-choice" role="group" aria-label="Habit type"><button type="button" className={kind === "build" ? "selected" : ""} aria-pressed={kind === "build"} onClick={() => { setKind("build"); setUnit("times"); }}>Build a habit</button><button type="button" className={kind === "limit" ? "selected" : ""} aria-pressed={kind === "limit"} onClick={() => { setKind("limit"); setUnit("hours"); }}>Keep in check</button></div>
    <p className="form-intro">{kind === "limit" ? "Set a daily limit, then record the actual amount. Days within your limit count as complete." : "Link this habit to an identity to cast a vote when you complete it."}</p>
    <label className="field"><span>{kind === "limit" ? "What do you want to reduce?" : "What will you do?"}</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder={kind === "limit" ? "Screen time" : "Read a chapter"}/></label>
    <label className="field"><span>{kind === "limit" ? "When will you check it?" : "When will it happen?"}</span><input value={cue} onChange={(event) => setCue(event.target.value)} placeholder={kind === "limit" ? "At the end of the day" : "After morning coffee"}/></label>
    <div className="field-grid">
      {kind === "limit" ? <label className="field"><span>Daily limit</span><input type="number" min="0" step="any" required value={limit} onChange={(event) => { const next = Number(event.target.value); setLimit(next); if (next === 0) setLimitMode("atMost"); }}/></label> : <label className="field"><span>Minimum effort</span><input type="number" min="1" step="any" required value={minimum} onChange={(event) => setMinimum(Number(event.target.value))}/></label>}
      <label className="field"><span>Unit</span><input required value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="hours, minutes, times"/></label>
    </div>
    {kind === "limit" && <label className="field"><span>Success means</span><select value={limitMode} onChange={(event) => setLimitMode(event.target.value as "under" | "atMost")}><option value="under" disabled={limit === 0}>Less than the limit</option><option value="atMost">At or below the limit</option></select></label>}
    <div className="field-grid">
      <label className="field"><span>Repeat</span><select value={frequency} onChange={(event) => setFrequency(event.target.value as Habit["frequency"])}><option value="daily">Every day</option><option value="weekdays">Weekdays</option></select></label>
      <label className="field"><span>Identity vote</span><select value={identityId} onChange={(event) => setIdentityId(event.target.value)}><option value="">No identity yet</option>{identities.filter((item) => !item.archived).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    </div>
    <label className="field"><span>Small restart after a missed day <em>optional</em></span><input maxLength={180} value={recoveryAction} onChange={(event) => setRecoveryAction(event.target.value)} placeholder={kind === "limit" ? "Check usage before lunch" : "Read one page, even on a busy day"}/><small>We’ll suggest this the next day. Leave blank for a two-minute version.</small></label>
    <div className="form-footer"><button className="btn btn-light">Create habit <ArrowRight size={17}/></button></div>
  </form>;
}

const suggestions = ["A reader", "An athlete", "A maker", "A learner", "A mindful person"];

export function IdentityForm({ onSave }: { onSave: (name: string, description: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  return <form className="form-stack" onSubmit={(event) => { event.preventDefault(); onSave(name, description); }}>
    <div className="identity-suggestions" role="group" aria-label="Identity ideas">{suggestions.map((item) => <button type="button" key={item} className={name === item ? "selected" : ""} aria-pressed={name === item} onClick={() => setName(item)}>{item}</button>)}</div>
    <label className="field"><span>I am becoming…</span><input autoFocus required value={name} onChange={(event) => setName(event.target.value)} placeholder="A reader"/></label>
    <label className="field"><span>What does this mean to you? <em>optional</em></span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="I make time to learn every day"/></label>
    <div className="form-footer"><button className="btn btn-light">Add identity <ArrowRight size={17}/></button></div>
  </form>;
}

type CoverChoice = { id: number; title: string; author: string };

export function BookForm({ book, onSave }: { book?: Book; onSave: (input: Pick<Book, "title" | "author" | "totalUnits" | "coverId">) => void }) {
  const [title, setTitle] = useState(book?.title ?? "");
  const [author, setAuthor] = useState(book?.author ?? "");
  const [totalUnits, setTotalUnits] = useState(book?.totalUnits ?? 12);
  const [coverId, setCoverId] = useState<number | null | undefined>(book?.coverId);
  const [choices, setChoices] = useState<CoverChoice[]>([]);
  const [coverStatus, setCoverStatus] = useState("");
  const [finding, setFinding] = useState(false);
  const preview = coverIdFor({ title, coverId });
  async function findCovers() {
    if (title.trim().length < 2) { setCoverStatus("Enter a title first."); return; }
    setFinding(true); setCoverStatus(""); setChoices([]);
    try {
      const query = new URLSearchParams({ title: title.trim(), author: author.trim() });
      const response = await fetch(`/api/book-covers?${query}`);
      const result = await response.json() as { covers: CoverChoice[]; error?: string };
      setChoices(result.covers);
      setCoverStatus(result.error ?? (result.covers.length ? "Choose the edition that matches your book." : "No matching edition found. You can still save this book."));
    } catch { setCoverStatus("Cover search is unavailable right now. You can still save the book."); }
    finally { setFinding(false); }
  }
  function submit(event: FormEvent) { event.preventDefault(); onSave({ title, author, totalUnits, coverId }); }
  return <form onSubmit={submit} className="form-stack">
    {book && <p className="form-intro">{book.currentUnit} {book.unit} recorded. The total cannot be less than this.</p>}
    <label className="field"><span>Book title</span><input autoFocus required value={title} onChange={(event) => { setTitle(event.target.value); setCoverId(undefined); setChoices([]); setCoverStatus(""); }} placeholder="The book you are reading"/></label>
    <label className="field"><span>Author</span><input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Author name"/></label>
    <label className="field"><span>{book?.unit === "pages" ? "Total pages" : "Number of chapters"}</span><input type="number" min={Math.max(1, book?.currentUnit ?? 1)} step="1" required value={totalUnits} onChange={(event) => setTotalUnits(Number(event.target.value))}/></label>
    <div className="cover-picker"><div className="cover-picker-head"><div className="cover-picker-preview">{preview ? <img src={coverUrl(preview)} alt="Selected book cover" onError={(event) => { event.currentTarget.style.display = "none"; }}/> : <span>No cover</span>}</div><div><strong>Book cover</strong><p>{preview ? "A cover is ready for your shelf." : "Find an edition for your shelf."}</p><button type="button" className="btn btn-outline" onClick={() => void findCovers()} disabled={finding}>{finding ? "Searching…" : "Find a cover"}</button>{preview && <button type="button" className="cover-remove" onClick={() => setCoverId(null)}>Remove cover</button>}</div></div>{coverStatus && <p className="cover-picker-status" role="status">{coverStatus}</p>}{choices.length > 0 && <div className="cover-options" aria-label="Matching book covers">{choices.map((choice) => <button type="button" key={`${choice.id}:${choice.title}`} className={preview === choice.id ? "selected" : ""} onClick={() => { setCoverId(choice.id); setCoverStatus(`${choice.title} selected.`); }} aria-label={`Use cover for ${choice.title} by ${choice.author}`} aria-pressed={preview === choice.id}><img src={coverUrl(choice.id)} alt="" loading="lazy"/><span>{choice.title}<small>{choice.author}</small></span></button>)}</div>}</div>
    <div className="form-footer"><button className="btn btn-light">{book ? "Save changes" : "Add to shelf"} <ArrowRight size={17}/></button></div>
  </form>;
}

export function ReadingForm({ book, onSave }: { book: Book; onSave: (unit: number) => void }) {
  const [unit, setUnit] = useState(book.currentUnit);
  const single = book.unit === "chapters" ? "chapter" : "page";
  function submit(event: FormEvent) { event.preventDefault(); onSave(unit); }
  return <form onSubmit={submit} className="form-stack">
    <p className="form-intro">{book.title} · {book.currentUnit} of {book.totalUnits} {book.unit}</p>
    {book.unit === "pages" && <p className="legacy-note">This book was added before chapter tracking. Its page history is preserved.</p>}
    <label className="field"><span>Which {single} have you finished?</span><input autoFocus type="number" min="0" max={book.totalUnits} step="1" required value={unit} onChange={(event) => setUnit(Number(event.target.value))}/></label>
    <div className="reading-preview"><BookOpen size={19}/><span>{unit > book.currentUnit ? `${unit - book.currentUnit} ${book.unit} added` : unit < book.currentUnit ? `${book.currentUnit - unit} ${book.unit} corrected` : `Choose a different ${single}`}</span><strong>{Math.round(bookProgress(unit, book.totalUnits))}%</strong></div>
    <div className="form-footer"><button className="btn btn-light">Save {single} <ArrowRight size={17}/></button></div>
  </form>;
}
