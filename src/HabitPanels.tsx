"use client";

import { useState, type FormEvent } from "react";
import { Check, ChevronRight, Plus, Trash2, X } from "lucide-react";
import { lastDays } from "./metrics";
import type { AppData, Habit, HabitLog } from "./model";

export function habitLimitMet(habit: Habit, value: number): boolean {
  if (habit.limit === undefined) return false;
  return habit.limitMode === "atMost" ? value <= habit.limit : value < habit.limit;
}

export function limitLabel(habit: Habit): string {
  return `${habit.limitMode === "atMost" ? "At most" : "Under"} ${habit.limit} ${habit.unit}`;
}

function HabitList({ data, habits, today, onToggle, onEffort, onRemove }: { data: AppData; habits: Habit[]; today: string; onToggle: (habit: Habit, completed: boolean) => void; onEffort: (habit: Habit) => void; onRemove: (habit: Habit) => void }) {
  return <div className="habit-list">{habits.map((habit, index) => {
    const log = data.habitLogs.find((item) => item.id === `${habit.id}:${today}`);
    const identity = data.identities.find((item) => item.id === habit.identityId);
    return <article className={`habit-row ${log ? "done" : ""}`} key={habit.id}>
      <span className="habit-index">{String(index + 1).padStart(2, "0")}</span>
      <button className="habit-check" onClick={() => onToggle(habit, Boolean(log))} aria-label={`${log ? "Undo" : "Complete"} ${habit.title}`} aria-pressed={Boolean(log)}>{log && <Check size={18}/>}</button>
      <div className="habit-copy"><h3>{habit.title}</h3><p>{habit.cue || "Whenever it fits your day"} <span>·</span> minimum {habit.minimum} {habit.unit}</p></div>
      {identity && <span className="habit-identity">{identity.name}</span>}
      <button className="row-arrow" onClick={() => onEffort(habit)} aria-label={`Log effort for ${habit.title}`}><ChevronRight size={19}/></button>
      <button className="habit-remove" onClick={() => onRemove(habit)} aria-label={`Remove ${habit.title}`} title={`Remove ${habit.title}`}><Trash2 size={15}/></button>
    </article>;
  })}</div>;
}

export function HabitPanels({ data, today, activeHabits, onToggle, onEffort, onLimit, onNewLimit, onRemove }: {
  data: AppData; today: string; activeHabits: Habit[];
  onToggle: (habit: Habit, completed: boolean) => void;
  onEffort: (habit: Habit) => void;
  onLimit: (habit: Habit) => void;
  onNewLimit: () => void;
  onRemove: (habit: Habit) => void;
}) {
  const build = activeHabits.filter((habit) => habit.kind !== "limit");
  const limits = activeHabits.filter((habit) => habit.kind === "limit");
  const buildDone = build.filter((habit) => data.habitLogs.some((log) => log.id === `${habit.id}:${today}`)).length;
  const limitsMet = limits.filter((habit) => data.habitLogs.some((log) => log.id === `${habit.id}:${today}` && log.met === true)).length;
  return <>
    <section className="panel habits-panel"><div className="section-heading"><div><h2>Today’s habits</h2><p>{buildDone} of {build.length} complete</p></div></div>
      {build.length ? <HabitList data={data} habits={build} today={today} onToggle={onToggle} onEffort={onEffort} onRemove={onRemove}/> : <div className="empty"><h3>No habits yet</h3><p>Add one action you want to repeat.</p></div>}
    </section>
    <section className="panel habits-panel limit-panel"><div className="section-heading"><div><h2>Keep in check</h2><p>{limitsMet} of {limits.length} within limit today</p></div><button className="text-action" onClick={onNewLimit}><Plus size={15}/> Add limit</button></div>
      {limits.length ? <div className="habit-list">{limits.map((habit, index) => {
        const log = data.habitLogs.find((item) => item.id === `${habit.id}:${today}`);
        const met = log?.met === true;
        const identity = data.identities.find((item) => item.id === habit.identityId);
        return <article className={`habit-row limit-row ${met ? "done" : log ? "missed" : ""}`} key={habit.id}>
          <span className="habit-index">{String(index + 1).padStart(2, "0")}</span>
          <button className="habit-check" onClick={() => onLimit(habit)} aria-label={`${log ? "Update" : "Record"} check-in for ${habit.title}`}>{met ? <Check size={18}/> : log ? <X size={16}/> : null}</button>
          <div className="habit-copy"><h3>{habit.title}</h3><p>{limitLabel(habit)}{log ? ` · recorded ${log.value} ${habit.unit}` : habit.cue ? ` · ${habit.cue}` : ""}</p></div>
          {log && <span className={`limit-status ${met ? "met" : "over"}`}>{met ? "Within limit" : "Over limit"}</span>}
          {!log && identity && <span className="habit-identity">{identity.name}</span>}
          <button className="row-arrow" onClick={() => onLimit(habit)} aria-label={`Check ${habit.title}`}><ChevronRight size={19}/></button>
          <button className="habit-remove" onClick={() => onRemove(habit)} aria-label={`Remove ${habit.title}`} title={`Remove ${habit.title}`}><Trash2 size={15}/></button>
        </article>;
      })}</div> : <div className="empty"><h3>Give yourself a limit</h3><p>Track something you want less of, like screen time under 2 hours.</p><button className="text-action" onClick={onNewLimit}>Create a limit <ChevronRight size={15}/></button></div>}
    </section>
  </>;
}

export function LimitCheckForm({ habit, log, onSave, onClear }: { habit: Habit; log?: HabitLog; onSave: (value: number) => void; onClear: () => void }) {
  const [amount, setAmount] = useState(log ? String(log.value) : "");
  const actual = Number(amount);
  const valid = amount.trim() !== "" && Number.isFinite(actual) && actual >= 0;
  const met = valid && habitLimitMet(habit, actual);
  function submit(event: FormEvent) { event.preventDefault(); if (valid) onSave(actual); }
  return <form className="form-stack" onSubmit={submit}>
    <p className="form-intro">{habit.title} · {limitLabel(habit)}. Record what happened today.</p>
    <label className="field"><span>Actual {habit.unit} today</span><input autoFocus type="number" min="0" step="any" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0"/></label>
    {valid && <div className={`limit-preview ${met ? "met" : "over"}`} role="status">{met ? "Within your limit" : "Over your limit"}<strong>{actual} {habit.unit}</strong></div>}
    <div className="form-footer limit-form-footer">{log && <button type="button" className="text-action" onClick={onClear}>Remove check-in</button>}<button className="btn btn-light">Save today <ChevronRight size={17}/></button></div>
  </form>;
}

export function LimitAnalytics({ data, now }: { data: AppData; now: Date }) {
  const limits = data.habits.filter((habit) => habit.kind === "limit" && !habit.archived);
  if (!limits.length) return null;
  const days = lastDays(14, now);
  return <section className="panel limit-analytics"><div className="section-heading"><div><h2>Keep in check</h2><p>Your last 14 days. Blank days have no check-in.</p></div></div>
    <div className="limit-analytics-grid">{limits.map((habit) => {
      const logs = days.map((day) => data.habitLogs.find((log) => log.id === `${habit.id}:${day}`));
      const recorded = logs.filter(Boolean).length;
      const met = logs.filter((log) => log?.met === true).length;
      return <div className="limit-analytics-card" key={habit.id}><div><h3>{habit.title}</h3><p>{limitLabel(habit)}</p></div><div className="limit-analytics-count"><strong>{met}</strong><span>of {recorded} recorded days within limit</span></div><div className="limit-day-strip" role="img" aria-label={`${habit.title}: ${met} of ${recorded} recorded days within limit in the last 14 days`}>{days.map((day, index) => <i key={day} className={logs[index]?.met === true ? "met" : logs[index] ? "over" : ""} title={`${day}: ${logs[index] ? `${logs[index]!.value} ${habit.unit}, ${logs[index]!.met ? "within" : "over"} limit` : "no check-in"}`}/>)}</div></div>;
    })}</div>
  </section>;
}
