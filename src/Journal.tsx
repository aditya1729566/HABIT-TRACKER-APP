"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CalendarDays, Trash2 } from "lucide-react";
import { dateKey, lastDays } from "./metrics";
import { JOURNAL_METRICS, type JournalEntry, type JournalMetric, type JournalRatings } from "./model";

const formatDay = (date: string) => new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));

function JournalForm({ entry, onSave, onRemove }: {
  entry?: JournalEntry;
  onSave: (body: string, ratings: JournalRatings) => void;
  onRemove: () => void;
}) {
  const [body, setBody] = useState(entry?.body ?? "");
  const [ratings, setRatings] = useState<JournalRatings>(entry?.ratings ?? {});
  const [confirmRemove, setConfirmRemove] = useState(false);
  function submit(event: FormEvent) { event.preventDefault(); onSave(body, ratings); }
  return <form className="journal-form" onSubmit={submit}>
    <label className="field journal-writing"><span>How did your day go?</span><textarea value={body} onChange={(event) => setBody(event.target.value)} rows={9} maxLength={20_000} placeholder="Write about what happened, what you felt, what you learned, or anything you want to remember."/></label>
    <div className="journal-ratings-head"><h3>Rate your day</h3><p>Choose any that feel useful. 1 is low, 7 is high.</p></div>
    <div className="journal-ratings">{JOURNAL_METRICS.map(({ key, label }) => <div className="journal-rating" key={key}><div className="journal-rating-top"><span>{label}</span><strong>{ratings[key] ?? "—"}<small> / 7</small></strong></div><div className="journal-rating-scale" role="group" aria-label={`${label} rating`}>{[1, 2, 3, 4, 5, 6, 7].map((value) => <button type="button" key={value} aria-label={`${label} ${value} of 7`} aria-pressed={ratings[key] === value} className={ratings[key] === value ? "selected" : ""} onClick={() => setRatings((current) => { const next = { ...current }; if (next[key] === value) delete next[key]; else next[key] = value; return next; })}>{value}</button>)}</div></div>)}</div>
    {confirmRemove && <div className="journal-remove-confirm"><p>Delete this day’s writing and ratings?</p><div><button type="button" className="btn btn-outline" onClick={() => setConfirmRemove(false)}>Keep entry</button><button type="button" className="btn btn-light" onClick={onRemove}>Delete entry</button></div></div>}
    <div className="journal-form-footer">{entry && !confirmRemove && <button type="button" className="text-action" onClick={() => setConfirmRemove(true)}><Trash2 size={15}/> Delete entry</button>}<button className="btn btn-light" disabled={!body.trim() && !Object.values(ratings).some((value) => value !== undefined)}>{entry ? "Save changes" : "Save entry"} <ArrowRight size={16}/></button></div>
  </form>;
}

export function JournalView({ entries, today, onSave, onRemove }: {
  entries: JournalEntry[]; today: string;
  onSave: (date: string, body: string, ratings: JournalRatings) => void;
  onRemove: (date: string) => void;
}) {
  const [date, setDate] = useState(today);
  const entry = entries.find((item) => item.date === date);
  const history = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  return <div className="journal-layout"><section className="panel journal-editor"><div className="journal-editor-head"><div><CalendarDays size={20}/><h2>{formatDay(date)}</h2></div><label className="field"><span>Entry date</span><input type="date" max={today} value={date} onChange={(event) => { if (event.target.value && event.target.value <= today) setDate(event.target.value); }}/></label></div>
    <JournalForm key={`${date}:${entry?.updatedAt ?? "new"}`} entry={entry} onSave={(body, ratings) => onSave(date, body, ratings)} onRemove={() => onRemove(date)}/>
  </section><aside className="panel journal-history"><h2>Past entries</h2><p>{history.length} {history.length === 1 ? "day" : "days"} recorded</p>{history.length ? <div className="journal-history-list">{history.map((item) => <button key={item.date} className={item.date === date ? "selected" : ""} onClick={() => setDate(item.date)}><span>{formatDay(item.date)}</span><strong>{item.body || "Ratings only"}</strong><small>{Object.values(item.ratings).filter((value) => value !== undefined).length} ratings</small></button>)}</div> : <div className="journal-history-empty">Your entries will appear here.</div>}</aside></div>;
}

export function JournalAnalytics({ entries, now }: { entries: JournalEntry[]; now: Date }) {
  const [metric, setMetric] = useState<JournalMetric>("mood");
  const [range, setRange] = useState<"30" | "90" | "all">("30");
  const chartRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (chartRef.current) chartRef.current.scrollLeft = chartRef.current.scrollWidth; }, [range]);
  const earliest = [...entries].sort((a, b) => a.date.localeCompare(b.date))[0]?.date;
  const allDays = earliest ? Math.max(30, Math.round((new Date(`${dateKey(now)}T12:00:00`).getTime() - new Date(`${earliest}T12:00:00`).getTime()) / 86_400_000) + 1) : 30;
  const days = lastDays(range === "all" ? allDays : Number(range), now);
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  const values = days.map((day) => byDate.get(day)?.ratings[metric]);
  const recorded = values.filter((value): value is number => value !== undefined);
  const average = recorded.length ? (recorded.reduce((sum, value) => sum + value, 0) / recorded.length).toFixed(1) : "—";
  return <section className="panel journal-analytics" aria-labelledby="journal-trends-title"><div className="section-heading"><div><h2 id="journal-trends-title">Journal trends</h2><p>Blank days and unrated categories stay blank.</p></div><span className="journal-days-count">{days.filter((day) => byDate.has(day)).length} entries</span></div>
    <div className="journal-range-tabs" role="group" aria-label="Journal trend range">{(["30", "90", "all"] as const).map((value) => <button key={value} className={range === value ? "selected" : ""} aria-pressed={range === value} onClick={() => setRange(value)}>{value === "all" ? "All time" : `${value} days`}</button>)}</div>
    <div className="journal-metric-tabs" role="group" aria-label="Journal trend category">{JOURNAL_METRICS.map((item) => <button key={item.key} className={metric === item.key ? "selected" : ""} aria-pressed={metric === item.key} onClick={() => setMetric(item.key)}>{item.label}</button>)}</div>
    <div className="journal-trend-head"><div><span>{JOURNAL_METRICS.find((item) => item.key === metric)?.label} average</span><strong>{average}<small> / 7</small></strong></div><p>Based on {recorded.length} rated {recorded.length === 1 ? "day" : "days"}</p></div>
    <div className="journal-chart" ref={chartRef} role="img" tabIndex={0} aria-label={`${metric} ratings over ${range === "all" ? "all recorded time" : `the last ${range} days`}: ${days.flatMap((day, index) => values[index] === undefined ? [] : [`${day} ${values[index]} of 7`]).join(", ") || "no ratings"}`}><div className="journal-chart-inner" style={{ width: range === "30" ? "100%" : `${Math.max(280, days.length * 10)}px` }}><div className="journal-chart-bars" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0,1fr))` }}>{days.map((day, index) => <div className="journal-chart-day" key={day} title={`${day}: ${values[index] === undefined ? "unrated" : `${values[index]} of 7`}`}><span style={{ height: values[index] === undefined ? "0%" : `${values[index]! / 7 * 100}%` }}/></div>)}</div><div className="journal-chart-labels"><span>{days[0].slice(5)}</span><span>{days[Math.floor(days.length / 2)].slice(5)}</span><span>{days[days.length - 1].slice(5)}</span></div></div></div>
    <div className="journal-average-grid">{JOURNAL_METRICS.map((item) => {
      const scores = days.map((day) => byDate.get(day)?.ratings[item.key]).filter((value): value is number => value !== undefined);
      return <div key={item.key}><span>{item.label}</span><strong>{scores.length ? (scores.reduce((sum, value) => sum + value, 0) / scores.length).toFixed(1) : "—"}<small> / 7</small></strong><em>{scores.length} rated {scores.length === 1 ? "day" : "days"}</em></div>;
    })}</div>
  </section>;
}
