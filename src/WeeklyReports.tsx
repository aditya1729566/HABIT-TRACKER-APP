"use client";

import { useState } from "react";
import { CalendarDays, Clock3, Lightbulb, RotateCcw } from "lucide-react";
import type { WeeklyReport } from "./model";

const formatDate = (date: string) => new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));
const obstacleLabel: Record<string, string> = { time: "Not enough time", energy: "Low energy", distraction: "Distractions", forgot: "Forgot", environment: "Environment", other: "Other" };

export function WeeklyReports({ reports }: { reports: WeeklyReport[] }) {
  const sorted = [...reports].sort((a, b) => b.weekEnd.localeCompare(a.weekEnd));
  const [selected, setSelected] = useState("");
  const report = sorted.find((item) => item.weekEnd === selected) ?? sorted[0];
  const ranked = report ? [...report.habits].filter((habit) => habit.planned).sort((a, b) => b.completed / b.planned - a.completed / a.planned || b.planned - a.planned || a.title.localeCompare(b.title)) : [];
  const strongest = ranked[0];
  const weakest = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;
  return <section className="panel weekly-report" aria-labelledby="weekly-report-title"><div className="section-heading"><div><h2 id="weekly-report-title">Sunday report</h2><p>Generated on Sunday evening when the site is open, or on your next visit.</p></div>{report && <label className="field weekly-report-select"><span>Week ending</span><select value={report.weekEnd} onChange={(event) => setSelected(event.target.value)}>{sorted.map((item) => <option key={item.weekEnd} value={item.weekEnd}>{formatDate(item.weekEnd)}</option>)}</select></label>}</div>
    {report ? <><div className="weekly-report-date"><CalendarDays size={17}/><span>{formatDate(report.weekStart)} – {formatDate(report.weekEnd)}</span></div><div className="weekly-report-totals"><div><strong>{report.completed}<small> / {report.planned}</small></strong><span>scheduled habits completed</span></div><div><strong>{report.recoveries}</strong><span>small restarts</span></div><div><strong>{report.focusMinutes}<small> min</small></strong><span>focus time</span></div></div>
      <div className="weekly-report-columns"><div><h3>Habit consistency</h3>{strongest ? <div className="report-line"><span>Strongest</span><strong>{strongest.title} · {strongest.completed}/{strongest.planned}</strong></div> : <p>No scheduled habits this week.</p>}{weakest ? <div className="report-line"><span>Needs attention</span><strong>{weakest.title} · {weakest.completed}/{weakest.planned}</strong></div> : <p>{strongest ? "Add another habit for a comparison." : ""}</p>}{report.missedHabits.length > 0 && <div className="report-sublist"><span>Gaps in the record</span>{report.missedHabits.slice(0, 4).map((item) => <p key={item.title}>{item.title} · {item.count} scheduled {item.count === 1 ? "day" : "days"} without a full completion</p>)}</div>}</div>
        <div><h3>Time invested</h3><div className="report-line"><span>Reading</span><strong>{report.chapters} net chapters</strong></div>{report.focusByLabel.length ? report.focusByLabel.slice(0, 5).map((item) => <div className="report-line" key={item.label}><span>{item.label}</span><strong>{item.minutes} min</strong></div>) : <p>No focus sessions recorded.</p>}<p className="report-note"><Clock3 size={14}/> Reading time is unknown; only chapters are recorded.</p></div>
        <div><h3>Common obstacles</h3>{report.obstacles.length ? report.obstacles.map((item) => <div className="report-line" key={item.label}><span>{obstacleLabel[item.label] ?? item.label}</span><strong>{item.count} {item.count === 1 ? "note" : "notes"}</strong></div>) : <p>No obstacle notes recorded. Small restarts can include one.</p>}</div></div>
      <div className="weekly-adjustment"><Lightbulb size={20}/><div><strong>One adjustment for next week</strong><p>{report.recommendation}</p></div></div></> : <div className="weekly-report-empty"><RotateCcw size={23}/><p>Your first Sunday report will appear after Sunday evening. It will use only activity recorded in this browser.</p></div>}
  </section>;
}
