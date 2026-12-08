import type { AppData, Goal, TimerState } from "./model";

export function dateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function lastDays(count: number, now = new Date()): string[] {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (count - 1 - i));
    return dateKey(date);
  });
}

export function remainingSeconds(timer: TimerState | undefined, now = Date.now()): number {
  if (!timer) return 25 * 60;
  if (timer.status === "paused") return timer.remainingSeconds;
  return Math.max(0, timer.remainingSeconds - Math.floor((now - Date.parse(timer.startedAt)) / 1000));
}

export function goalProgress(goal: Goal, data: AppData): number {
  if (goal.source === "book") return data.books.find((book) => book.id === goal.sourceId)?.currentPage ?? 0;
  if (goal.source === "focus") return Math.floor(data.focusSessions.reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60);
  if (goal.source === "habit") return data.habitLogs.filter((log) => log.habitId === goal.sourceId).length;
  return Math.max(0, goal.startValue + data.goalEntries.filter((entry) => entry.goalId === goal.id).reduce((sum, entry) => sum + entry.delta, 0));
}

export function dailySeries(data: AppData, days = 14, now = new Date()) {
  return lastDays(days, now).map((date) => ({
    date,
    habits: data.habitLogs.filter((log) => log.date === date).length,
    pages: Math.max(0, data.readingLogs.filter((log) => log.date === date).reduce((sum, log) => sum + log.delta, 0)),
    focusMinutes: Math.round(data.focusSessions.filter((session) => dateKey(new Date(session.endedAt)) === date).reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60),
    votes: data.votes.filter((vote) => vote.date === date).length,
  }));
}

export function bookProgress(current: number, total: number): number { return total > 0 ? Math.min(100, Math.max(0, current / total * 100)) : 0; }
export function goalPercent(current: number, target: number): number { return target > 0 ? Math.min(100, Math.max(0, current / target * 100)) : 0; }
