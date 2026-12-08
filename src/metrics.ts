import type { AppData, Book, Goal, TimerState } from "./model";

export const BOOK_TARGET = 56;
export const BOOK_TARGET_DEADLINE = "2027-12-31";

export function booksFinishedByDeadline(books: Book[]): number {
  return books.filter((book) => book.status === "finished" && (!book.finishedAt || dateKey(new Date(book.finishedAt)) <= BOOK_TARGET_DEADLINE)).length;
}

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
  if (goal.source === "book") return data.books.find((book) => book.id === goal.sourceId)?.currentUnit ?? 0;
  if (goal.source === "focus") return Math.floor(data.focusSessions.reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60);
  if (goal.source === "habit") return data.habitLogs.filter((log) => log.habitId === goal.sourceId).length;
  return Math.max(0, goal.startValue + data.goalEntries.filter((entry) => entry.goalId === goal.id).reduce((sum, entry) => sum + entry.delta, 0));
}

export function dailySeries(data: AppData, days = 14, now = new Date()) {
  return lastDays(days, now).map((date) => ({
    date,
    habits: data.habitLogs.filter((log) => log.date === date && log.met !== false).length,
    limitsMissed: data.habitLogs.filter((log) => log.date === date && log.met === false).length,
    chapters: Math.max(0, data.readingLogs.filter((log) => log.date === date && log.unit === "chapters").reduce((sum, log) => sum + log.delta, 0)),
    legacyPages: Math.max(0, data.readingLogs.filter((log) => log.date === date && log.unit === "pages").reduce((sum, log) => sum + log.delta, 0)),
    focusMinutes: Math.round(data.focusSessions.filter((session) => dateKey(new Date(session.endedAt)) === date).reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60),
    votes: data.votes.filter((vote) => vote.date === date).length,
  }));
}

export function bookProgress(current: number, total: number): number { return total > 0 ? Math.min(100, Math.max(0, current / total * 100)) : 0; }
export function goalPercent(current: number, target: number): number { return target > 0 ? Math.min(100, Math.max(0, current / target * 100)) : 0; }

export function activityForDate(data: AppData, date: string) {
  const habits = data.habitLogs.filter((log) => log.date === date && log.met !== false).length;
  const limitsMissed = data.habitLogs.filter((log) => log.date === date && log.met === false).length;
  const votes = data.votes.filter((vote) => vote.date === date).length;
  const reading = data.readingLogs.filter((log) => log.date === date && log.delta > 0).length;
  const recoveries = data.recoveryLogs.filter((log) => log.date === date).length;
  const chapters = Math.max(0, data.readingLogs.filter((log) => log.date === date && log.unit === "chapters").reduce((sum, log) => sum + log.delta, 0));
  const legacyPages = Math.max(0, data.readingLogs.filter((log) => log.date === date && log.unit === "pages").reduce((sum, log) => sum + log.delta, 0));
  const sessions = data.focusSessions.filter((session) => dateKey(new Date(session.endedAt)) === date);
  const journals = data.journalEntries.some((entry) => entry.date === date) ? 1 : 0;
  const focusMinutes = Math.round(sessions.reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60);
  const score = habits + recoveries + votes + reading + sessions.length + journals;
  return { date, habits, recoveries, limitsMissed, votes, reading, chapters, legacyPages, focusMinutes, journals, score, level: Math.min(4, score) };
}

export function activityStreak(data: AppData, now = new Date()): number {
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (activityForDate(data, dateKey(cursor)).score === 0) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (streak < 366 && activityForDate(data, dateKey(cursor)).score > 0) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
