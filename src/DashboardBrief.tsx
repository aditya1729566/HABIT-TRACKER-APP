"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Clock3, Pause, Play, RotateCcw } from "lucide-react";
import { dailyCompletion, nextScheduledHabit, recoveryCandidates } from "./habitInsights";
import { remainingSeconds } from "./metrics";
import type { AppData, Habit, RecoveryObstacle, TimerState } from "./model";

const shortDate = (date: string) => new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));

export function TodayBrief({ data, today, onHabit, onRecovery }: { data: AppData; today: string; onHabit: (habit: Habit) => void; onRecovery: (habit: Habit) => void }) {
  const progress = dailyCompletion(data, today);
  const next = nextScheduledHabit(data, today);
  const recovery = recoveryCandidates(data, today);
  return <section className={`panel today-brief ${progress.allDone ? "day-complete" : ""}`} aria-label="Today’s progress and next habit">
    <div className="today-brief-grid"><div className="today-progress"><span>Today’s progress</span><div className="today-progress-number"><strong>{progress.completed}</strong><span>/ {progress.due} habits</span></div><div className="today-progress-track" role="progressbar" aria-label="Habits completed today" aria-valuenow={progress.completed} aria-valuemin={0} aria-valuemax={progress.due || 1}><i style={{ width: `${progress.due ? progress.completed / progress.due * 100 : 0}%` }}/></div><p>{progress.allDone ? <><Check size={14}/> All done for today</> : progress.due ? `${progress.due - progress.completed} still open today` : "No habits scheduled today"}</p></div>
      <div className="next-habit"><span>Up next</span>{next ? <><h2>{next.habit.title}</h2><p>{next.date === today ? next.habit.cue || (next.habit.kind === "limit" ? "Record today’s amount" : "Ready when you are") : shortDate(next.date)}</p>{next.date === today && <button className="text-action" onClick={() => onHabit(next.habit)}>Open habit <ArrowRight size={15}/></button>}</> : <><h2>All caught up</h2><p>Your next habit will appear here.</p></>}</div></div>
    {recovery.length > 0 && <div className="recovery-strip"><div><RotateCcw size={17}/><strong>Never miss twice</strong><span>Yesterday was missed. A small action today can restart the rhythm.</span></div><div className="recovery-list">{recovery.map(({ habit, action, overLimit, done }) => <div key={habit.id}><div><strong>{habit.title}</strong><span>{overLimit ? "Over your limit yesterday" : "No completion recorded yesterday"} · {action}</span></div>{done ? <span className="recovery-done"><Check size={14}/> Recorded</span> : <button className="btn btn-outline" onClick={() => onRecovery(habit)}>Small restart <ArrowRight size={14}/></button>}</div>)}</div></div>}
  </section>;
}

export function CompactTimer({ timer, now, minutes, onStart, onPause, onResume, onOpen }: { timer?: TimerState; now: number; minutes: number; onStart: () => void; onPause: () => void; onResume: () => void; onOpen: () => void }) {
  const seconds = timer ? remainingSeconds(timer, now) : minutes * 60;
  const total = timer?.durationSeconds ?? minutes * 60;
  const progress = timer ? Math.max(0, Math.min(100, (total - seconds) / Math.max(1, total) * 100)) : 0;
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return <section className="panel compact-timer" aria-label="Compact focus timer"><div className="compact-timer-icon"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45" className="dial-track"/><circle cx="50" cy="50" r="45" className="dial-progress" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progress}/></svg><Clock3 size={22}/></div><div className="compact-timer-copy"><span>{timer?.mode === "break" ? "Break timer" : "Focus timer"}</span><strong role="timer" aria-label={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds remaining`}>{clock}</strong><small>{timer ? timer.label : `${minutes} minute session`}</small></div><div className="compact-timer-actions">{timer ? <button className="btn btn-light" onClick={timer.status === "running" ? onPause : onResume}>{timer.status === "running" ? <Pause size={16}/> : <Play size={16}/>} {timer.status === "running" ? "Pause" : "Resume"}</button> : <button className="btn btn-light" onClick={onStart} disabled={!Number.isFinite(minutes) || minutes < 1 || minutes > 240}><Play size={16}/> Start focus</button>}<button className="text-action" onClick={onOpen}>Open timer <ArrowRight size={14}/></button></div></section>;
}

const obstacles: { value: RecoveryObstacle; label: string }[] = [
  { value: "time", label: "Not enough time" }, { value: "energy", label: "Low energy" }, { value: "distraction", label: "Distractions" },
  { value: "forgot", label: "Forgot" }, { value: "environment", label: "Environment" }, { value: "other", label: "Something else" },
];

export function RecoveryForm({ habit, action, onSave }: { habit: Habit; action: string; onSave: (obstacle?: RecoveryObstacle) => void }) {
  const [obstacle, setObstacle] = useState<RecoveryObstacle | "">("");
  function submit(event: FormEvent) { event.preventDefault(); onSave(obstacle || undefined); }
  return <form className="form-stack" onSubmit={submit}><p className="form-intro">One missed day does not have to become two. Try this small action today:</p><div className="recovery-action-card"><RotateCcw size={20}/><strong>{action}</strong><span>{habit.title}</span></div><label className="field"><span>What got in the way yesterday? <em>optional</em></span><select value={obstacle} onChange={(event) => setObstacle(event.target.value as RecoveryObstacle | "")}><option value="">Skip this question</option>{obstacles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><p className="quiet-note">This records a recovery step. It does not mark the full habit complete.</p><div className="form-footer"><button className="btn btn-light">I did the small action <Check size={16}/></button></div></form>;
}
