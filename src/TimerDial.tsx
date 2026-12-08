"use client";

import { Pause, Play, RotateCcw, Square } from "lucide-react";
import { remainingSeconds } from "./metrics";
import type { TimerState } from "./model";

export function TimerDial({ timer, now, duration, onDuration, mode, onMode, label, onLabel, onStart, onPause, onResume, onFinish, onReset, compact = false }: {
  timer?: TimerState; now: number; duration: number; onDuration: (minutes: number) => void;
  mode: "focus" | "break"; onMode: (mode: "focus" | "break") => void;
  label: string; onLabel: (value: string) => void; onStart: () => void; onPause: () => void;
  onResume: () => void; onFinish: () => void; onReset: () => void; compact?: boolean;
}) {
  const seconds = timer ? remainingSeconds(timer, now) : Math.max(0, duration * 60);
  const total = Math.max(1, timer?.durationSeconds ?? duration * 60);
  const percent = timer ? Math.max(0, Math.min(1, (total - seconds) / total)) : 0;
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return <section className={`timer-panel ${compact ? "compact" : ""}`} aria-label="Focus timer">
    <div className="timer-panel-top"><div><span className="kicker">THE FOCUS ROOM</span><h2>Give this moment your attention.</h2></div><span className="timer-state"><span className={`state-dot ${timer?.status === "running" ? "live" : ""}`}/>{timer ? timer.status : "READY"}</span></div>
    <div className="timer-layout"><div className="dial-wrap">
      <svg className="dial" viewBox="0 0 320 320" aria-hidden="true">
        <circle cx="160" cy="160" r="140" className="dial-track"/>
        <circle cx="160" cy="160" r="140" className="dial-progress" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - percent * 100}/>
        {Array.from({ length: 60 }, (_, i) => <line key={i} x1="160" y1="10" x2="160" y2={i % 5 === 0 ? "23" : "18"} transform={`rotate(${i * 6} 160 160)`} className={i % 5 === 0 ? "dial-tick major" : "dial-tick"}/>)}
      </svg>
      <div className="dial-center"><span className="dial-caption">{timer?.mode === "break" || !timer && mode === "break" ? "RESET YOUR MIND" : "STAY WITH IT"}</span><strong role="timer" aria-live="off" aria-label={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds remaining`}>{clock}</strong><span className="dial-caption">{timer?.label ?? (label || "DEEP WORK")}</span></div>
    </div><div className="timer-side">
      {!timer ? <><div className="timer-choice" role="group" aria-label="Timer mode"><button className={mode === "focus" ? "selected" : ""} onClick={() => onMode("focus")} aria-pressed={mode === "focus"}>Focus</button><button className={mode === "break" ? "selected" : ""} onClick={() => onMode("break")} aria-pressed={mode === "break"}>Break</button></div><div className="timer-presets" role="group" aria-label="Timer length">{[25, 45, 60].map((minutes) => <button key={minutes} className={duration === minutes ? "selected" : ""} onClick={() => onDuration(minutes)} aria-pressed={duration === minutes}>{minutes}<small>min</small></button>)}</div><label className="field timer-custom"><span>Custom minutes</span><input type="number" min="1" max="240" value={duration || ""} onChange={(event) => onDuration(Number(event.target.value))}/></label><label className="field"><span>What are you working on?</span><input value={label} onChange={(event) => onLabel(event.target.value)} placeholder="Reading, writing, studying…"/></label><button className="btn btn-light timer-primary" onClick={onStart} disabled={!Number.isFinite(duration) || duration < 1 || duration > 240}><Play size={18} fill="currentColor"/> Begin session</button></> : <><p className="timer-active-label">{timer.label}</p><p className="timer-note">Your session stays on the clock if you leave this page. Finish it to add the time to your analytics.</p><div className="timer-controls"><button className="btn btn-light" onClick={timer.status === "running" ? onPause : onResume}>{timer.status === "running" ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}{timer.status === "running" ? "Pause" : "Resume"}</button><button className="btn btn-outline" onClick={onFinish}><Square size={16}/> Finish</button><button className="icon-control" onClick={onReset} aria-label="Discard timer"><RotateCcw size={18}/></button></div></>}
    </div></div>
  </section>;
}
