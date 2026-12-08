"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import type { Book, Habit, Identity } from "./model";
import { bookProgress } from "./metrics";

export function HabitForm({ identities, selectedIdentityId, onSave }: {
  identities: Identity[];
  selectedIdentityId?: string;
  onSave: (input: Pick<Habit, "title" | "cue" | "identityId" | "minimum" | "unit" | "frequency">) => void;
}) {
  const [title, setTitle] = useState("");
  const [cue, setCue] = useState("");
  const [identityId, setIdentityId] = useState(selectedIdentityId ?? identities.find((item) => item.featured && !item.archived)?.id ?? "");
  const [minimum, setMinimum] = useState(1);
  const [unit, setUnit] = useState("times");
  const [frequency, setFrequency] = useState<Habit["frequency"]>("daily");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ title, cue, identityId: identityId || undefined, minimum, unit, frequency });
  }

  return <form onSubmit={submit} className="form-stack">
    <p className="form-intro">Choose an action small enough to repeat. Link it to an identity to earn a vote when you follow through.</p>
    <label className="field"><span>What will you do?</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Read a chapter"/></label>
    <label className="field"><span>When will it happen?</span><input value={cue} onChange={(event) => setCue(event.target.value)} placeholder="After morning coffee"/><small>A clear cue makes the action easier to notice.</small></label>
    <div className="field-grid">
      <label className="field"><span>Minimum effort</span><input type="number" min="1" step="any" required value={minimum} onChange={(event) => setMinimum(Number(event.target.value))}/></label>
      <label className="field"><span>Unit</span><input required value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="chapters, minutes, times"/></label>
    </div>
    <div className="field-grid">
      <label className="field"><span>Repeat</span><select value={frequency} onChange={(event) => setFrequency(event.target.value as Habit["frequency"])}><option value="daily">Every day</option><option value="weekdays">Weekdays</option></select></label>
      <label className="field"><span>Identity vote</span><select value={identityId} onChange={(event) => setIdentityId(event.target.value)}><option value="">No identity yet</option>{identities.filter((item) => !item.archived).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    </div>
    <div className="form-footer"><button className="btn btn-light">Create habit <ArrowRight size={17}/></button></div>
  </form>;
}

const suggestions = ["A reader", "An athlete", "A maker", "A learner", "A mindful person"];

export function IdentityForm({ onSave }: { onSave: (name: string, description: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  return <form className="form-stack" onSubmit={(event) => { event.preventDefault(); onSave(name, description); }}>
    <p className="form-intro">Choose a direction that feels meaningful to you. Add as many identities as you need; each can collect its own evidence.</p>
    <div className="identity-suggestions" role="group" aria-label="Identity ideas">{suggestions.map((item) => <button type="button" key={item} className={name === item ? "selected" : ""} aria-pressed={name === item} onClick={() => setName(item)}>{item}</button>)}</div>
    <label className="field"><span>I am becoming…</span><input autoFocus required value={name} onChange={(event) => setName(event.target.value)} placeholder="A reader"/></label>
    <label className="field"><span>What does this mean to you? <em>optional</em></span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="I make time to learn every day"/></label>
    <div className="form-footer"><button className="btn btn-light">Add identity <ArrowRight size={17}/></button></div>
  </form>;
}

export function BookForm({ onSave }: { onSave: (input: Pick<Book, "title" | "author" | "totalUnits">) => void }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [totalUnits, setTotalUnits] = useState(12);
  function submit(event: FormEvent) { event.preventDefault(); onSave({ title, author, totalUnits }); }
  return <form onSubmit={submit} className="form-stack">
    <p className="form-intro">Add a book to your shelf. Its chapters become a simple, trackable reading path.</p>
    <label className="field"><span>Book title</span><input autoFocus required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="The book you are reading"/></label>
    <label className="field"><span>Author</span><input value={author} onChange={(event) => setAuthor(event.target.value)} placeholder="Author name"/></label>
    <label className="field"><span>Number of chapters</span><input type="number" min="1" step="1" required value={totalUnits} onChange={(event) => setTotalUnits(Number(event.target.value))}/></label>
    <div className="form-footer"><button className="btn btn-light">Add to shelf <ArrowRight size={17}/></button></div>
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
