"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { habitStreak, habitWindow, isHabitComplete, isHabitDue, hasRecovery, signalRelationships } from "./habitInsights";
import { JOURNAL_METRICS, type AppData, type Habit, type JournalMetric } from "./model";

const percent = (completed: number, due: number) => due ? `${Math.round(completed / due * 100)}%` : "—";

export function HabitAnalytics({ data, today, onRemove, onRestore }: { data: AppData; today: string; onRemove: (habit: Habit) => void; onRestore: (habit: Habit) => void }) {
  const habits = [...data.habits].sort((a, b) => Number(a.archived) - Number(b.archived) || a.createdAt.localeCompare(b.createdAt));
  return <section className="panel habit-analytics" aria-labelledby="habit-analytics-title"><div className="section-heading"><div><h2 id="habit-analytics-title">Habit consistency</h2><p>Completion rates use scheduled days through yesterday. Recovery steps are shown separately.</p></div></div>
    {habits.length ? <div className="habit-analytics-grid">{habits.map((habit) => {
      const week = habitWindow(data, habit, today, 7);
      const month = habitWindow(data, habit, today, 30);
      const lifetime = data.habitLogs.filter((log) => log.habitId === habit.id && log.met !== false).length;
      const recoveries = data.recoveryLogs.filter((log) => log.habitId === habit.id).length;
      const streak = habitStreak(data, habit, today);
      return <article className="habit-analytics-card" key={habit.id}><div className="habit-analytics-top"><div><h3>{habit.title}</h3><span>{habit.archived ? "Removed from schedule" : habit.kind === "limit" ? "Keep in check" : "Build a habit"}</span></div>{habit.archived ? <button className="text-action" onClick={() => onRestore(habit)}><RotateCcw size={14}/> Restore</button> : <button className="text-action" onClick={() => onRemove(habit)}>Remove</button>}</div>
        <div className="habit-analytics-numbers"><div><strong>{percent(week.completed, week.due)}</strong><span>7 days · {week.completed}/{week.due}</span></div><div><strong>{percent(month.completed, month.due)}</strong><span>30 days · {month.completed}/{month.due}</span></div><div><strong>{streak}</strong><span>current return streak</span></div></div>
        <div className="habit-history-strip" role="img" aria-label={`${habit.title}: ${month.completed} of ${month.due} scheduled days completed, ${month.recovered} recovery days in the last 30 days`}>{month.dates.map((date) => {
          const due = isHabitDue(habit, date);
          const state = !due ? "off" : isHabitComplete(data, habit.id, date) ? "done" : hasRecovery(data, habit.id, date) ? "recovered" : "missed";
          return <i key={date} className={state} title={`${date}: ${state === "off" ? "not scheduled" : state}`}/>;
        })}</div><div className="habit-analytics-foot"><span>{lifetime} full completions</span><span>{recoveries} small restarts</span></div>
      </article>;
    })}</div> : <p className="quiet-note">Add a habit to see its consistency here.</p>}
  </section>;
}

function RelationshipCard({ item }: { item: ReturnType<typeof signalRelationships>[number] }) {
  const maxX = Math.max(1, ...item.points.map((point) => point.x));
  const maxY = Math.max(1, ...item.points.map((point) => point.y));
  return <article className="relationship-card"><div className="relationship-card-head"><h3>{item.title}</h3><span>{item.days} paired days</span></div>{item.coefficient === null ? <div className="relationship-empty">Need at least 7 paired days with variation in both measures.</div> : <><div className="relationship-plot" role="img" aria-label={`${item.title}: correlation ${item.coefficient.toFixed(2)} across ${item.days} paired days`}><span className="relationship-axis-y">{item.yLabel}</span>{item.points.map((point, index) => <i key={index} style={{ left: `${5 + point.x / maxX * 90}%`, bottom: `${5 + point.y / maxY * 90}%` }}/>)}</div><div className="relationship-result"><span>{item.xLabel} →</span><strong>r = {item.coefficient.toFixed(2)}</strong></div></>}</article>;
}

export function Relationships({ data, today }: { data: AppData; today: string }) {
  const [metric, setMetric] = useState<JournalMetric>("mood");
  const signals = signalRelationships(data, new Date(`${today}T12:00:00`), metric);
  return <section className="panel relationships" aria-labelledby="relationships-title"><div className="section-heading"><div><h2 id="relationships-title">Patterns across your days</h2><p>Focus time, chapters and journal ratings over the last 90 days.</p></div></div><label className="field relationship-select"><span>Journal rating to compare</span><select value={metric} onChange={(event) => setMetric(event.target.value as JournalMetric)}>{JOURNAL_METRICS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label><div className="relationship-grid">{signals.map((item) => <RelationshipCard key={item.key} item={item}/>)}</div><p className="relationship-caveat">These are associations in your recorded days. They do not show that one activity caused another. Unrecorded journal ratings are excluded from rating comparisons.</p></section>;
}
