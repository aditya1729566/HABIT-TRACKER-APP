import { beforeEach, describe, expect, it } from "vitest";
import { db, clearData, loadData } from "@/db";
import * as actions from "@/actions";
import { BOOK_TARGET, activityForDate, activityStreak, booksFinishedByDeadline, dateKey } from "@/metrics";
import { addDays, isHabitDue, recoveryCandidates } from "@/habitInsights";

beforeEach(async () => { await clearData(); });

describe("personal tracking", () => {
  it("features one of several identities and records a single voluntary vote", async () => {
    await actions.addIdentity("A reader", "I read regularly");
    await actions.addIdentity("An athlete");
    const reader = (await db.identities.where("name").equals("A reader").first())!;
    const athlete = (await db.identities.where("name").equals("An athlete").first())!;
    expect(reader.featured).toBe(true);
    await actions.featureIdentity(athlete.id);
    expect((await db.identities.get(reader.id))?.featured).toBe(false);
    expect((await db.identities.get(athlete.id))?.featured).toBe(true);
    await actions.addHabit({ title: "Read", cue: "After breakfast", identityId: reader.id, minimum: 1, unit: "chapters", frequency: "daily" });
    const habit = (await db.habits.toArray())[0];
    await actions.toggleHabit(habit.id, 1);
    await actions.toggleVote(habit.id);
    await actions.toggleVote(habit.id);
    await actions.toggleVote(habit.id);
    expect(await db.votes.count()).toBe(1);
    await actions.toggleHabit(habit.id, 1);
    expect(await db.votes.count()).toBe(0);
  });
  it("records limit check-ins without treating over-limit days as completions", async () => {
    await actions.addIdentity("Mindful with my time");
    const identity = (await db.identities.toArray())[0];
    await actions.addHabit({ title: "Screen time", cue: "Evening", identityId: identity.id, minimum: 1, unit: "hours", frequency: "daily", kind: "limit", limit: 2, limitMode: "under" });
    const habit = (await db.habits.toArray())[0];
    await actions.recordLimitHabit(habit.id, 2, "2026-12-08");
    expect((await db.habitLogs.toArray())[0].met).toBe(false);
    expect(activityForDate(await loadData(), "2026-12-08")).toMatchObject({ habits: 0, limitsMissed: 1, level: 0 });
    await expect(actions.toggleVote(habit.id, "2026-12-08")).rejects.toThrow(/Meet/);
    await actions.recordLimitHabit(habit.id, 1.5, "2026-12-08");
    expect(await db.habitLogs.count()).toBe(1);
    expect(activityForDate(await loadData(), "2026-12-08")).toMatchObject({ habits: 1, limitsMissed: 0, level: 1 });
    await actions.toggleVote(habit.id, "2026-12-08");
    expect(await db.votes.count()).toBe(1);
    await actions.recordLimitHabit(habit.id, 2.5, "2026-12-08");
    expect(await db.votes.count()).toBe(0);
    await actions.clearLimitHabit(habit.id, "2026-12-08");
    expect(await db.habitLogs.count()).toBe(0);

    await actions.addHabit({ title: "Cigarettes", cue: "Evening", minimum: 1, unit: "times", frequency: "daily", kind: "limit", limit: 0, limitMode: "atMost" });
    const zero = (await db.habits.toArray()).find((item) => item.title === "Cigarettes")!;
    await actions.recordLimitHabit(zero.id, 0, "2026-12-08");
    expect((await db.habitLogs.get(`${zero.id}:2026-12-08`))?.met).toBe(true);
  });
  it("records one small restart, then removes and restores a habit without deleting history", async () => {
    const today = dateKey();
    await actions.addHabit({ title: "Practice guitar", cue: "After dinner", minimum: 30, unit: "minutes", frequency: "daily", recoveryAction: "Play for two minutes" });
    const habit = (await db.habits.toArray())[0];
    await db.habits.update(habit.id, { createdAt: new Date(`${addDays(today, -3)}T12:00:00`).toISOString() });
    expect(recoveryCandidates(await loadData(), today)).toHaveLength(1);
    await actions.recordRecovery(habit.id, "time", today);
    await actions.recordRecovery(habit.id, "time", today);
    expect(await db.recoveryLogs.count()).toBe(1);
    expect(activityForDate(await loadData(), today)).toMatchObject({ habits: 0, recoveries: 1, level: 1 });
    await actions.toggleHabit(habit.id, 30, today);
    await actions.archiveHabit(habit.id);
    expect((await db.habits.get(habit.id))?.archived).toBe(true);
    expect(await db.habitLogs.count()).toBe(1);
    expect(await db.recoveryLogs.count()).toBe(1);
    await actions.restoreHabit(habit.id);
    expect(isHabitDue((await db.habits.get(habit.id))!, today)).toBe(true);
  });

  it("updates a Sunday report after corrections without making duplicate reports", async () => {
    await actions.addHabit({ title: "Write", cue: "Morning", minimum: 1, unit: "pages", frequency: "daily" });
    const habit = (await db.habits.toArray())[0];
    await db.habits.update(habit.id, { createdAt: "2026-11-30T12:00:00.000Z" });
    await actions.toggleHabit(habit.id, 1, "2026-12-01");
    await actions.ensureWeeklyReports(new Date(2026, 11, 7, 9));
    expect((await db.weeklyReports.get("2026-12-06"))?.completed).toBe(1);
    const count = await db.weeklyReports.count();
    await actions.toggleHabit(habit.id, 1, "2026-12-01");
    await actions.ensureWeeklyReports(new Date(2026, 11, 7, 9));
    expect(await db.weeklyReports.count()).toBe(count);
    expect((await db.weeklyReports.get("2026-12-06"))?.completed).toBe(0);
  });
  it("records chapter progress, corrections and completion", async () => {
    await actions.addBook({ title: "A book", author: "Someone", totalUnits: 12 });
    const book = (await db.books.toArray())[0];
    expect(book.unit).toBe("chapters");
    await actions.logReading(book.id, 4);
    await actions.logReading(book.id, 3);
    expect((await db.books.get(book.id))?.currentUnit).toBe(3);
    expect((await db.readingLogs.toArray()).map((log) => log.delta).sort((a, b) => a - b)).toEqual([-1, 4]);
    await actions.logReading(book.id, 12);
    expect((await db.books.get(book.id))?.status).toBe("finished");
  });
  it("edits a book without losing reading history and removes related records together", async () => {
    await actions.addBook({ title: "Original", author: "", totalUnits: 4 });
    const book = (await db.books.toArray())[0];
    await actions.logReading(book.id, 3);
    await expect(actions.updateBook(book.id, { title: "Revised", author: "Author", totalUnits: 2 })).rejects.toThrow(/already recorded/);
    const completed = await actions.updateBook(book.id, { title: "Revised", author: "Author", totalUnits: 3 });
    expect(completed.completedNow).toBe(true);
    expect(booksFinishedByDeadline(await db.books.toArray())).toBe(1);
    await actions.updateBook(book.id, { title: "Revised", author: "Author", totalUnits: 5 });
    expect(booksFinishedByDeadline(await db.books.toArray())).toBe(0);
    expect(await db.readingLogs.count()).toBe(1);
    await actions.removeBook(book.id);
    expect(await db.books.count()).toBe(0);
    expect(await db.readingLogs.count()).toBe(0);
  });
  it("counts the 56-book target only through the end of 2027", async () => {
    await actions.addBook({ title: "Example", author: "", totalUnits: 1 });
    const book = (await db.books.toArray())[0];
    await actions.logReading(book.id, 1);
    expect(booksFinishedByDeadline(await db.books.toArray())).toBe(1);
    await db.books.update(book.id, { finishedAt: "2028-01-02T00:00:00.000Z" });
    expect(booksFinishedByDeadline(await db.books.toArray())).toBe(0);
    expect(BOOK_TARGET).toBe(56);
  });
  it("counts recorded activity by calendar day and carries a streak across a year boundary", async () => {
    await actions.addHabit({ title: "Read", cue: "", minimum: 1, unit: "chapters", frequency: "daily" });
    const habit = (await db.habits.toArray())[0];
    await actions.toggleHabit(habit.id, 1, "2025-12-31");
    await actions.toggleHabit(habit.id, 1, "2026-01-01");
    const data = await loadData();
    expect(activityForDate(data, "2025-12-31").level).toBe(1);
    expect(activityForDate(data, "2025-12-30").level).toBe(0);
    expect(activityStreak(data, new Date(2026, 0, 2))).toBe(2);
  });
  it("saves one editable journal entry per day and counts it as recorded activity", async () => {
    const today = dateKey();
    const first = await actions.saveJournal({ date: today, body: "A thoughtful day", ratings: { mood: 6, peacefulness: 5 } });
    const edited = await actions.saveJournal({ date: today, body: "A quieter day", ratings: { mood: 4, energy: 3 } });
    expect(edited.createdAt).toBe(first.createdAt);
    expect(await db.journalEntries.count()).toBe(1);
    expect((await db.journalEntries.get(today))?.ratings).toEqual({ mood: 4, energy: 3 });
    expect(activityForDate(await loadData(), today)).toMatchObject({ journals: 1, level: 1 });
    await expect(actions.saveJournal({ date: today, body: "", ratings: { mood: 8 } })).rejects.toThrow(/1 to 7/);
    await actions.removeJournal(today);
    expect(activityForDate(await loadData(), today)).toMatchObject({ journals: 0, level: 0 });
  });
  it("reconciles an expired timer once after the page has been away", async () => {
    await actions.startTimer(60, "focus", "Reading");
    await db.timer.update("current", { startedAt: new Date(Date.now() - 70_000).toISOString() });
    await actions.reconcileTimer();
    await actions.reconcileTimer();
    expect(await db.timer.count()).toBe(0);
    expect(await db.focusSessions.count()).toBe(1);
  });
  it("uses a stable daily identity for habit logs", () => {
    expect(dateKey(new Date(2026, 11, 8))).toBe("2026-12-08");
  });
});
