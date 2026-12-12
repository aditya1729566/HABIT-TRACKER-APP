import { db, loadData } from "./db";
import { addDays, generateWeeklyReport, isHabitDue, recoveryActionFor, reportableSundays } from "./habitInsights";
import { dateKey, remainingSeconds } from "./metrics";
import { JOURNAL_METRICS, type Book, type Goal, type Habit, type JournalEntry, type JournalRatings, type RecoveryObstacle, type TimerState, type WeeklyReport } from "./model";

const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();

export async function addIdentity(name: string, description = "") {
  if (!name.trim()) throw new Error("Give this identity a name.");
  await db.transaction("rw", db.identities, async () => {
    const first = (await db.identities.count()) === 0;
    await db.identities.add({ id: id(), name: name.trim(), description: description.trim(), featured: first, archived: false, createdAt: now() });
  });
}

export async function featureIdentity(identityId: string) {
  await db.transaction("rw", db.identities, async () => {
    const selected = await db.identities.get(identityId);
    if (!selected || selected.archived) throw new Error("Choose an available identity.");
    for (const identity of await db.identities.toArray()) {
      if (identity.featured !== (identity.id === identityId)) await db.identities.update(identity.id, { featured: identity.id === identityId });
    }
  });
}

export async function addHabit(input: Pick<Habit, "title" | "cue" | "identityId" | "minimum" | "unit" | "frequency" | "kind" | "limit" | "limitMode" | "recoveryAction">) {
  if (!input.title.trim()) throw new Error("Name the action.");
  if ((input.recoveryAction?.length ?? 0) > 180) throw new Error("Keep the recovery action under 180 characters.");
  if (input.kind === "limit") {
    if (!Number.isFinite(input.limit) || input.limit === undefined || input.limit < 0) throw new Error("Set a limit of zero or more.");
    if ((input.limitMode ?? "under") === "under" && input.limit === 0) throw new Error("Use 'At most' for a zero limit.");
  } else if (!Number.isFinite(input.minimum) || input.minimum <= 0) throw new Error("Set a minimum greater than zero.");
  await db.habits.add({ ...input, id: id(), title: input.title.trim(), cue: input.cue.trim(), unit: input.unit.trim() || "times", kind: input.kind ?? "build", limitMode: input.kind === "limit" ? input.limitMode ?? "under" : undefined, limit: input.kind === "limit" ? input.limit : undefined, recoveryAction: input.recoveryAction?.trim(), createdAt: now(), archived: false });
}

export async function archiveHabit(habitId: string) {
  await db.transaction("rw", db.habits, db.habitLogs, db.recoveryLogs, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit) throw new Error("Habit not found.");
    if (habit.archived) return;
    const today = dateKey();
    const recorded = Boolean(await db.habitLogs.get(`${habitId}:${today}`)) || Boolean(await db.recoveryLogs.get(`${habitId}:${today}`));
    await db.habits.put({ ...habit, archived: true, inactivePeriods: [...(habit.inactivePeriods ?? []), { from: recorded ? addDays(today, 1) : today }] });
  });
}

export async function restoreHabit(habitId: string) {
  await db.transaction("rw", db.habits, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit) throw new Error("Habit not found.");
    if (!habit.archived) return;
    const periods = [...(habit.inactivePeriods ?? [])];
    const open = periods.findLastIndex((period) => !period.to);
    if (open >= 0) periods[open] = { ...periods[open], to: dateKey() };
    await db.habits.put({ ...habit, archived: false, inactivePeriods: periods });
  });
}

export async function recordRecovery(habitId: string, obstacle?: RecoveryObstacle, date = dateKey()) {
  const allowed = ["time", "energy", "distraction", "forgot", "environment", "other"];
  if (obstacle && !allowed.includes(obstacle)) throw new Error("Choose a listed obstacle.");
  const key = `${habitId}:${date}`;
  await db.transaction("rw", db.habits, db.habitLogs, db.recoveryLogs, async () => {
    const habit = await db.habits.get(habitId);
    const yesterday = addDays(date, -1);
    if (!habit || habit.archived || !isHabitDue(habit, yesterday)) throw new Error("No missed habit to recover.");
    const previous = await db.habitLogs.get(`${habitId}:${yesterday}`);
    if (previous?.met !== false && previous) throw new Error("Yesterday was already complete.");
    if (await db.recoveryLogs.get(`${habitId}:${yesterday}`)) throw new Error("Yesterday was already recovered.");
    if (await db.recoveryLogs.get(key)) return;
    await db.recoveryLogs.add({ id: key, habitId, date, action: recoveryActionFor(habit), obstacle, at: now() });
  });
}

export async function ensureWeeklyReports(at = new Date()) {
  const data = await loadData();
  const sundays = reportableSundays(data, at);
  if (!sundays.length) return;
  await db.transaction("rw", db.weeklyReports, async () => {
    for (const weekEnd of sundays) {
      const existing = await db.weeklyReports.get(weekEnd);
      const draft = generateWeeklyReport(data, weekEnd, existing?.generatedAt ?? now());
      const withoutTime = ({ generatedAt: _generatedAt, ...body }: WeeklyReport) => { void _generatedAt; return body; };
      if (existing && JSON.stringify(withoutTime(existing)) === JSON.stringify(withoutTime(draft))) continue;
      await db.weeklyReports.put({ ...draft, generatedAt: now() });
    }
  });
}

export async function updateHabit(habitId: string, changes: Partial<Habit>) {
  await db.transaction("rw", db.habits, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit) throw new Error("Habit not found.");
    await db.habits.put({ ...habit, ...changes, id: habit.id });
  });
}

export async function recordLimitHabit(habitId: string, value: number, date = dateKey()) {
  if (!Number.isFinite(value) || value < 0) throw new Error("Enter an amount of zero or more.");
  const key = `${habitId}:${date}`;
  await db.transaction("rw", db.habits, db.habitLogs, db.votes, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit || habit.kind !== "limit" || habit.limit === undefined) throw new Error("Limit habit not found.");
    const met = habit.limitMode === "atMost" ? value <= habit.limit : value < habit.limit;
    await db.habitLogs.put({ id: key, habitId, date, value, met, at: now() });
    if (!met) await db.votes.delete(key);
  });
}

export async function clearLimitHabit(habitId: string, date = dateKey()) {
  const key = `${habitId}:${date}`;
  await db.transaction("rw", db.habits, db.habitLogs, db.votes, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit || habit.kind !== "limit") throw new Error("Limit habit not found.");
    await db.habitLogs.delete(key);
    await db.votes.delete(key);
  });
}

export async function toggleHabit(habitId: string, value: number, date = dateKey()) {
  if (!Number.isFinite(value) || value < 0) throw new Error("Enter a valid effort.");
  const key = `${habitId}:${date}`;
  await db.transaction("rw", db.habits, db.habitLogs, db.votes, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit) throw new Error("Habit not found.");
    if (habit.kind === "limit") throw new Error("Record the actual amount for this limit habit.");
    const existing = await db.habitLogs.get(key);
    if (existing) {
      await db.habitLogs.delete(key);
      await db.votes.delete(key);
    } else {
      if (value < habit.minimum) throw new Error(`Record at least ${habit.minimum} ${habit.unit} to complete this action.`);
      await db.habitLogs.add({ id: key, habitId, date, value, at: now() });
    }
  });
}

export async function toggleVote(habitId: string, date = dateKey()) {
  const key = `${habitId}:${date}`;
  await db.transaction("rw", db.habits, db.habitLogs, db.votes, async () => {
    const habit = await db.habits.get(habitId);
    if (!habit?.identityId) throw new Error("Link an identity to cast a vote.");
    const log = await db.habitLogs.get(key);
    if (!log || log.met === false) throw new Error("Meet this habit's condition first.");
    if (await db.votes.get(key)) await db.votes.delete(key);
    else await db.votes.add({ id: key, habitId, identityId: habit.identityId, date, at: now() });
  });
}

export async function addBook(input: Pick<Book, "title" | "author" | "totalUnits" | "coverId">) {
  if (!input.title.trim()) throw new Error("Give the book a title.");
  if (!Number.isInteger(input.totalUnits) || input.totalUnits <= 0) throw new Error("Enter the total number of chapters.");
  await db.books.add({ ...input, title: input.title.trim(), author: input.author.trim(), id: id(), currentUnit: 0, unit: "chapters", status: "reading", startedAt: now() });
}

export async function updateBook(bookId: string, input: Pick<Book, "title" | "author" | "totalUnits" | "coverId">): Promise<{ book: Book; completedNow: boolean }> {
  if (!input.title.trim()) throw new Error("Give the book a title.");
  if (!Number.isInteger(input.totalUnits) || input.totalUnits <= 0) throw new Error("Enter a valid chapter count.");
  return db.transaction("rw", db.books, async () => {
    const book = await db.books.get(bookId);
    if (!book) throw new Error("Book not found.");
    if (input.totalUnits < book.currentUnit) throw new Error(`Total ${book.unit} cannot be less than the ${book.currentUnit} already recorded.`);
    const finished = book.currentUnit === input.totalUnits;
    const updated: Book = {
      ...book, title: input.title.trim(), author: input.author.trim(), totalUnits: input.totalUnits, coverId: input.coverId,
      status: finished ? "finished" : book.status === "finished" ? "reading" : book.status,
      finishedAt: finished ? book.finishedAt ?? now() : undefined,
    };
    await db.books.put(updated);
    return { book: updated, completedNow: book.status !== "finished" && updated.status === "finished" };
  });
}

export async function removeBook(bookId: string): Promise<void> {
  await db.transaction("rw", db.books, db.readingLogs, db.goals, db.goalEntries, async () => {
    if (!(await db.books.get(bookId))) throw new Error("Book not found.");
    const linkedGoals = await db.goals.filter((goal) => goal.source === "book" && goal.sourceId === bookId).toArray();
    for (const goal of linkedGoals) {
      await db.goalEntries.where("goalId").equals(goal.id).delete();
      await db.goals.delete(goal.id);
    }
    await db.readingLogs.where("bookId").equals(bookId).delete();
    await db.books.delete(bookId);
  });
}

export async function logReading(bookId: string, toUnit: number): Promise<{ book: Book; completedNow: boolean }> {
  if (!Number.isInteger(toUnit) || toUnit < 0) throw new Error("Enter a whole chapter or page number.");
  return db.transaction("rw", db.books, db.readingLogs, async () => {
    const book = await db.books.get(bookId);
    if (!book) throw new Error("Book not found.");
    if (toUnit > book.totalUnits) throw new Error(`This book has ${book.totalUnits} ${book.unit}.`);
    if (toUnit === book.currentUnit) throw new Error(`Enter a different ${book.unit === "chapters" ? "chapter" : "page"} to record progress.`);
    const at = now();
    await db.readingLogs.add({ id: id(), bookId, date: dateKey(), fromUnit: book.currentUnit, toUnit, delta: toUnit - book.currentUnit, unit: book.unit, at });
    const updated: Book = { ...book, currentUnit: toUnit, status: toUnit === book.totalUnits ? "finished" : "reading", finishedAt: toUnit === book.totalUnits ? at : undefined };
    await db.books.put(updated);
    return { book: updated, completedNow: book.status !== "finished" && updated.status === "finished" };
  });
}

export async function setBookStatus(bookId: string, status: Book["status"]) {
  await db.transaction("rw", db.books, async () => {
    const book = await db.books.get(bookId);
    if (!book) throw new Error("Book not found.");
    await db.books.put({ ...book, status });
  });
}

export async function addGoal(input: Pick<Goal, "title" | "source" | "sourceId" | "target" | "unit" | "startValue" | "dueDate">) {
  if (!input.title.trim()) throw new Error("Give the goal a name.");
  if (!Number.isFinite(input.target) || input.target <= 0) throw new Error("Set a target greater than zero.");
  if (!Number.isFinite(input.startValue) || input.startValue < 0) throw new Error("Enter a valid starting value.");
  if ((input.source === "book" || input.source === "habit") && !input.sourceId) throw new Error("Choose what this goal tracks.");
  await db.goals.add({ ...input, id: id(), title: input.title.trim(), unit: input.unit.trim() || "units", createdAt: now(), archived: false });
}

export async function addGoalProgress(goalId: string, delta: number, note = "") {
  if (!Number.isFinite(delta) || delta <= 0) throw new Error("Add an amount greater than zero.");
  const goal = await db.goals.get(goalId);
  if (!goal || goal.source !== "manual") throw new Error("This goal updates from its linked activity.");
  await db.goalEntries.add({ id: id(), goalId, delta, date: dateKey(), note: note.trim(), at: now() });
}

export async function updateGoal(goalId: string, changes: Partial<Goal>) {
  await db.transaction("rw", db.goals, async () => {
    const goal = await db.goals.get(goalId);
    if (!goal) throw new Error("Goal not found.");
    await db.goals.put({ ...goal, ...changes, id: goal.id });
  });
}

export async function saveJournal(input: Pick<JournalEntry, "date" | "body" | "ratings">): Promise<JournalEntry> {
  const parsed = new Date(`${input.date}T12:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(parsed.getTime()) || dateKey(parsed) !== input.date || input.date > dateKey()) throw new Error("Choose a valid date up to today.");
  const body = input.body.trim();
  if (body.length > 20_000) throw new Error("Keep the entry under 20,000 characters.");
  const allowed = new Set<string>(JOURNAL_METRICS.map((metric) => metric.key));
  const ratings: JournalRatings = {};
  for (const [key, value] of Object.entries(input.ratings)) {
    if (value === undefined) continue;
    if (!allowed.has(key) || !Number.isInteger(value) || value < 1 || value > 7) throw new Error("Ratings must be whole numbers from 1 to 7.");
    ratings[key as keyof JournalRatings] = value;
  }
  if (!body && !Object.keys(ratings).length) throw new Error("Write something or add a rating before saving.");
  return db.transaction("rw", db.journalEntries, async () => {
    const existing = await db.journalEntries.get(input.date);
    const entry = { date: input.date, body, ratings, createdAt: existing?.createdAt ?? now(), updatedAt: now() };
    await db.journalEntries.put(entry);
    return entry;
  });
}

export async function removeJournal(date: string): Promise<void> {
  await db.journalEntries.delete(date);
}

export async function startTimer(durationSeconds: number, mode: TimerState["mode"], label: string) {
  if (!Number.isInteger(durationSeconds) || durationSeconds < 60 || durationSeconds > 4 * 3600) throw new Error("Choose 1 minute to 4 hours.");
  await db.transaction("rw", db.timer, async () => {
    if (await db.timer.get("current")) throw new Error("Finish or reset the current timer first.");
    await db.timer.put({ id: "current", mode, status: "running", durationSeconds, remainingSeconds: durationSeconds, startedAt: now(), label: label.trim() || (mode === "focus" ? "Deep work" : "Break") });
  });
}

export async function pauseTimer() {
  await db.transaction("rw", db.timer, async () => {
    const timer = await db.timer.get("current");
    if (!timer || timer.status !== "running") return;
    await db.timer.put({ ...timer, status: "paused", remainingSeconds: remainingSeconds(timer) });
  });
}

export async function resumeTimer() {
  await db.transaction("rw", db.timer, async () => {
    const timer = await db.timer.get("current");
    if (!timer || timer.status !== "paused") return;
    await db.timer.put({ ...timer, status: "running", startedAt: now() });
  });
}

export async function finishTimer() {
  await db.transaction("rw", db.timer, db.focusSessions, async () => {
    const timer = await db.timer.get("current");
    if (!timer) return;
    const elapsedSeconds = timer.durationSeconds - remainingSeconds(timer);
    if (timer.mode === "focus" && elapsedSeconds > 0) await db.focusSessions.add({ id: id(), startedAt: new Date(Date.now() - elapsedSeconds * 1000).toISOString(), endedAt: now(), elapsedSeconds, label: timer.label });
    await db.timer.delete("current");
  });
}

export async function resetTimer() { await db.timer.delete("current"); }
export async function reconcileTimer() { const timer = await db.timer.get("current"); if (timer?.status === "running" && remainingSeconds(timer) <= 0) await finishTimer(); }
