"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { CalendarDays } from "lucide-react";
import { activityForDate, activityStreak, dateKey } from "./metrics";
import type { AppData } from "./model";

function dateAtNoon(key: string): Date { return new Date(`${key}T12:00:00`); }

export function ActivityCalendar({ data, now }: { data: AppData; now: Date }) {
  const thisYear = now.getFullYear();
  const allYears = [
    ...data.habitLogs.map((item) => Number(item.date.slice(0, 4))),
    ...data.votes.map((item) => Number(item.date.slice(0, 4))),
    ...data.readingLogs.map((item) => Number(item.date.slice(0, 4))),
    ...data.focusSessions.map((item) => new Date(item.endedAt).getFullYear()),
    ...data.journalEntries.map((item) => Number(item.date.slice(0, 4))),
    thisYear,
  ].filter(Number.isFinite);
  const firstYear = Math.min(...allYears);
  const years = Array.from({ length: thisYear - firstYear + 1 }, (_, index) => thisYear - index);
  const [year, setYear] = useState(thisYear);
  const [selected, setSelected] = useState(dateKey(now));
  const today = dateKey(now);

  const calendar = useMemo(() => {
    const first = new Date(year, 0, 1);
    const last = new Date(year, 11, 31);
    const dates: (string | null)[] = Array(first.getDay()).fill(null);
    for (let day = new Date(first); day <= last; day.setDate(day.getDate() + 1)) dates.push(dateKey(day));
    while (dates.length % 7) dates.push(null);
    const weeks = Array.from({ length: dates.length / 7 }, (_, index) => dates.slice(index * 7, index * 7 + 7));
    const months = Array.from({ length: 12 }, (_, month) => ({ label: new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(year, month, 1)), column: Math.floor((new Date(year, month, 1).getDay() + Math.round((new Date(year, month, 1).getTime() - first.getTime()) / 86_400_000)) / 7) + 1 }));
    return { dates: dates.filter((date): date is string => Boolean(date)), weeks, months };
  }, [year]);

  const activityByDate = useMemo(() => new Map(calendar.dates.map((date) => [date, activityForDate(data, date)])), [calendar, data]);
  const selectedDate = selected.startsWith(`${year}-`) ? selected : `${year}-01-01`;
  const detail = activityByDate.get(selectedDate)!;
  const activeDays = calendar.dates.filter((date) => date <= today && activityByDate.get(date)!.score > 0).length;

  function selectDay(date: string, focus = false) {
    setSelected(date);
    if (focus) requestAnimationFrame(() => document.getElementById(`activity-${date}`)?.focus());
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const index = calendar.dates.indexOf(date);
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (move === undefined) return;
    const next = calendar.dates[index + move];
    if (!next) return;
    event.preventDefault();
    selectDay(next, true);
  }

  return <section className="panel activity-calendar" aria-labelledby="calendar-title">
    <div className="calendar-head"><div><h2 id="calendar-title">Activity calendar</h2><p>Recorded activity, day by day.</p></div><label className="calendar-year"><span>Year</span><select value={year} onChange={(event) => { const next = Number(event.target.value); setYear(next); setSelected(next === thisYear ? dateKey(now) : `${next}-01-01`); }}>{years.map((value) => <option key={value} value={value}>{value}</option>)}</select></label></div>
    <div className="calendar-summary"><div><strong>{activeDays}</strong><span>active days in {year}</span></div><div><strong>{year === thisYear ? activityStreak(data, now) : "—"}</strong><span>current day streak</span></div><div><strong>{data.habitLogs.filter((item) => item.date.startsWith(`${year}-`)).length}</strong><span>habit check-ins recorded</span></div></div>
    <span className="calendar-swipe">Swipe horizontally to see the full year →</span>
    <div className="calendar-scroll" tabIndex={0} aria-label="Scroll the full year activity calendar horizontally on smaller screens"><div className="calendar-inner" style={{ width: `${calendar.weeks.length * 17 + 30}px` }}>
      <div className="calendar-months" style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, 14px)` }}>{calendar.months.map((month) => <span key={month.label} style={{ gridColumn: month.column }}>{month.label}</span>)}</div>
      <div className="calendar-body"><div className="calendar-weekdays"><span>Sun</span><span></span><span>Tue</span><span></span><span>Thu</span><span></span><span>Sat</span></div><div className="calendar-grid" style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, 14px)` }} role="grid" aria-label={`${year} activity by day`}>{calendar.weeks.flatMap((week, column) => week.map((date, row) => {
        if (!date) return <span key={`blank-${column}-${row}`} className="calendar-blank" style={{ gridColumn: column + 1, gridRow: row + 1 }} aria-hidden="true"/>;
        const activity = activityByDate.get(date)!;
        const future = date > today;
        const label = `${new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(dateAtNoon(date))}: ${activity.habits} habits completed, ${activity.recoveries} small restarts, ${activity.limitsMissed} limits over, ${activity.votes} votes, ${activity.chapters} chapters, ${activity.legacyPages} legacy pages, ${activity.focusMinutes} focus minutes, ${activity.journals} journal entries${future ? ". Future date" : ""}`;
        return <button key={date} id={`activity-${date}`} type="button" role="gridcell" className={`calendar-cell level-${future ? "future" : activity.level} ${selectedDate === date ? "selected" : ""}`} style={{ gridColumn: column + 1, gridRow: row + 1 }} aria-label={label} aria-selected={selectedDate === date} tabIndex={selectedDate === date ? 0 : -1} title={label} onClick={() => selectDay(date)} onKeyDown={(event) => onKeyDown(event, date)}/>;
      }))}</div></div></div></div>
    <div className="calendar-bottom"><div className="calendar-legend"><span>Less</span>{[0, 1, 2, 3, 4].map((level) => <i key={level} className={`calendar-cell level-${level}`} title={`${level === 4 ? "4 or more" : level} activities`}/>) }<span>More</span></div><p>Squares count completed habits, small restarts, votes, reading updates, focus sessions and journal entries. A limit over its target stays dark and appears in the day’s detail.</p></div>
    <div className="calendar-detail" aria-live="polite"><CalendarDays size={18}/><div><strong>{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(dateAtNoon(selectedDate))}</strong><p>{detail.score || detail.limitsMissed ? `${detail.habits} habits completed · ${detail.recoveries} small restarts · ${detail.limitsMissed} limits over · ${detail.votes} votes · ${detail.chapters} chapters${detail.legacyPages ? ` · ${detail.legacyPages} legacy pages` : ""} · ${detail.focusMinutes} focus minutes · ${detail.journals} journal entries` : "No activity recorded for this day."}</p></div></div>
  </section>;
}
