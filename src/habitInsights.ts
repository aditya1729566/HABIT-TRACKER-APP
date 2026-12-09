import { dateKey, dailySeries } from "./metrics";
import type { AppData, Habit, JournalMetric, WeeklyReport } from "./model";

export function addDays(date: string, amount: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return dateKey(new Date(year, month - 1, day + amount, 12));
}

function dayOfWeek(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, 12).getDay();
}

export function isHabitDue(habit: Habit, date: string): boolean {
  if (date < dateKey(new Date(habit.createdAt))) return false;
  if (habit.archived && !habit.inactivePeriods?.length) return false;
  if (habit.inactivePeriods?.some((period) => period.from <= date && (!period.to || date < period.to))) return false;
  return habit.frequency === "daily" || ![0, 6].includes(dayOfWeek(date));
}

export function isHabitComplete(data: AppData, habitId: string, date: string): boolean {
  return data.habitLogs.some((log) => log.id === `${habitId}:${date}` && log.met !== false);
}

export function dailyCompletion(data: AppData, date: string) {
  const due = data.habits.filter((habit) => !habit.archived && isHabitDue(habit, date));
  const completed = due.filter((habit) => isHabitComplete(data, habit.id, date)).length;
  return { due: due.length, completed, allDone: due.length > 0 && completed === due.length };
}

export function hasRecovery(data: AppData, habitId: string, date: string): boolean {
  return data.recoveryLogs.some((log) => log.id === `${habitId}:${date}`);
}

export function recoveryActionFor(habit: Habit): string {
  return habit.recoveryAction?.trim() || (habit.kind === "limit" ? `Check ${habit.title.toLowerCase()} once before midday` : `Do a two-minute version of ${habit.title.toLowerCase()}`);
}

export function recoveryCandidates(data: AppData, today: string) {
  const yesterday = addDays(today, -1);
  return data.habits.filter((habit) => !habit.archived && isHabitDue(habit, yesterday) && !isHabitComplete(data, habit.id, yesterday) && !hasRecovery(data, habit.id, yesterday) && !isHabitComplete(data, habit.id, today))
    .map((habit) => ({ habit, action: recoveryActionFor(habit), overLimit: data.habitLogs.some((log) => log.id === `${habit.id}:${yesterday}` && log.met === false), done: hasRecovery(data, habit.id, today) }));
}

export function nextScheduledHabit(data: AppData, today: string) {
  const active = data.habits.filter((habit) => !habit.archived).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (let offset = 0; offset < 8; offset++) {
    const date = addDays(today, offset);
    const habit = active.find((item) => isHabitDue(item, date) && (offset > 0 || !isHabitComplete(data, item.id, date)));
    if (habit) return { habit, date };
  }
  return null;
}

export function habitWindow(data: AppData, habit: Habit, today: string, days: number) {
  const through = addDays(today, -1);
  const dates = Array.from({ length: days }, (_, index) => addDays(through, index - days + 1));
  const due = dates.filter((date) => isHabitDue(habit, date));
  const completed = due.filter((date) => isHabitComplete(data, habit.id, date)).length;
  const recovered = due.filter((date) => !isHabitComplete(data, habit.id, date) && hasRecovery(data, habit.id, date)).length;
  return { dates, due: due.length, completed, recovered, rate: due.length ? completed / due.length : null };
}

export function habitStreak(data: AppData, habit: Habit, today: string): number {
  const hasToday = isHabitComplete(data, habit.id, today) || hasRecovery(data, habit.id, today);
  let cursor = hasToday ? today : addDays(today, -1);
  let streak = 0;
  for (let index = 0; index < 366; index++, cursor = addDays(cursor, -1)) {
    if (!isHabitDue(habit, cursor) && !hasRecovery(data, habit.id, cursor)) continue;
    if (!isHabitComplete(data, habit.id, cursor) && !hasRecovery(data, habit.id, cursor)) break;
    streak++;
  }
  return streak;
}

export function reportableSundays(data: AppData, now: Date): string[] {
  const first = [
    ...data.habits.map((habit) => dateKey(new Date(habit.createdAt))),
    ...data.focusSessions.map((session) => dateKey(new Date(session.endedAt))),
    ...data.readingLogs.map((log) => log.date),
    ...data.journalEntries.map((entry) => entry.date),
  ].sort()[0];
  if (!first) return [];
  const today = dateKey(now);
  const last = addDays(today, -(now.getDay() + (now.getDay() === 0 && now.getHours() < 20 ? 7 : 0)));
  let cursor = addDays(first, (7 - dayOfWeek(first)) % 7);
  const weeks: string[] = [];
  while (cursor <= last && weeks.length < 520) { weeks.push(cursor); cursor = addDays(cursor, 7); }
  return weeks;
}

export function generateWeeklyReport(data: AppData, weekEnd: string, generatedAt: string): WeeklyReport {
  const weekStart = addDays(weekEnd, -6);
  const dates = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const habits = data.habits.map((habit) => {
    const due = dates.filter((date) => isHabitDue(habit, date));
    const completed = due.filter((date) => isHabitComplete(data, habit.id, date)).length;
    const recoveries = data.recoveryLogs.filter((log) => log.habitId === habit.id && log.date >= weekStart && log.date <= weekEnd).length;
    return { habitId: habit.id, title: habit.title, planned: due.length, completed, recoveries };
  }).filter((item) => item.planned || item.recoveries).sort((a, b) => a.title.localeCompare(b.title));
  const sessions = data.focusSessions.filter((session) => { const date = dateKey(new Date(session.endedAt)); return date >= weekStart && date <= weekEnd; });
  const focusSeconds = new Map<string, number>();
  for (const session of sessions) focusSeconds.set(session.label, (focusSeconds.get(session.label) ?? 0) + session.elapsedSeconds);
  const focusByLabel = [...focusSeconds].map(([label, seconds]) => ({ label, minutes: Math.round(seconds / 60) })).sort((a, b) => b.minutes - a.minutes || a.label.localeCompare(b.label));
  const chapters = data.readingLogs.filter((log) => log.unit === "chapters" && log.date >= weekStart && log.date <= weekEnd).reduce((sum, log) => sum + log.delta, 0);
  const obstacleCounts = new Map<string, number>();
  for (const log of data.recoveryLogs) if (addDays(log.date, -1) >= weekStart && addDays(log.date, -1) <= weekEnd && log.obstacle) obstacleCounts.set(log.obstacle, (obstacleCounts.get(log.obstacle) ?? 0) + 1);
  const obstacles = [...obstacleCounts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  const missedHabits = habits.map((habit) => ({ title: habit.title, count: Math.max(0, habit.planned - habit.completed) })).filter((item) => item.count).sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  const weakest = [...habits].filter((habit) => habit.planned).sort((a, b) => a.completed / a.planned - b.completed / b.planned || b.planned - a.planned || a.title.localeCompare(b.title))[0];
  const weakDefinition = data.habits.find((habit) => habit.id === weakest?.habitId);
  const recommendation = weakest && weakest.completed < weakest.planned && weakDefinition
    ? `For ${weakest.title}, start with: ${recoveryActionFor(weakDefinition)}. Keep the full habit as your next step.`
    : "Protect one focused session for a skill you want to practice next week.";
  return { weekEnd, weekStart, generatedAt, planned: habits.reduce((sum, habit) => sum + habit.planned, 0), completed: habits.reduce((sum, habit) => sum + habit.completed, 0), recoveries: data.recoveryLogs.filter((log) => log.date >= weekStart && log.date <= weekEnd).length, habits, focusMinutes: Math.round(sessions.reduce((sum, session) => sum + session.elapsedSeconds, 0) / 60), focusByLabel, chapters, obstacles, missedHabits, recommendation };
}

function pearson(points: { x: number; y: number }[]): number | null {
  if (points.length < 7) return null;
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const covariance = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0);
  const varianceX = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0);
  const varianceY = points.reduce((sum, point) => sum + (point.y - meanY) ** 2, 0);
  return varianceX > 0 && varianceY > 0 ? covariance / Math.sqrt(varianceX * varianceY) : null;
}

export function signalRelationships(data: AppData, now: Date, metric: JournalMetric) {
  const days = dailySeries(data, 90, now);
  const ratings = new Map(data.journalEntries.map((entry) => [entry.date, entry.ratings[metric]]));
  const focusReading = days.filter((day) => day.focusMinutes || day.chapters).map((day) => ({ x: day.focusMinutes, y: day.chapters }));
  const focusRating = days.filter((day) => ratings.get(day.date) !== undefined).map((day) => ({ x: day.focusMinutes, y: ratings.get(day.date)! }));
  const readingRating = days.filter((day) => ratings.get(day.date) !== undefined).map((day) => ({ x: day.chapters, y: ratings.get(day.date)! }));
  return [
    { key: "focus-reading", title: "Focus and reading", xLabel: "Focus minutes", yLabel: "Chapters", points: focusReading },
    { key: "focus-rating", title: `Focus and ${metric}`, xLabel: "Focus minutes", yLabel: metric, points: focusRating },
    { key: "reading-rating", title: `Reading and ${metric}`, xLabel: "Chapters", yLabel: metric, points: readingRating },
  ].map((item) => ({ ...item, coefficient: pearson(item.points), days: item.points.length }));
}
