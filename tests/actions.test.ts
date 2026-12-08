import { beforeEach, describe, expect, it } from "vitest";
import { db, clearData, loadData } from "@/db";
import * as actions from "@/actions";
import { dateKey, goalProgress } from "@/metrics";

beforeEach(async () => { await clearData(); });

describe("personal tracking", () => {
  it("casts one vote for a completed habit and removes it when completion is undone", async () => {
    await actions.addIdentity("Reader");
    const identity = (await db.identities.toArray())[0];
    await actions.addHabit({ title: "Read", cue: "After breakfast", identityId: identity.id, minimum: 2, unit: "pages", frequency: "daily" });
    const habit = (await db.habits.toArray())[0];
    await expect(actions.toggleHabit(habit.id, 1)).rejects.toThrow(/at least 2/);
    await actions.toggleHabit(habit.id, 2);
    await actions.toggleVote(habit.id);
    await actions.toggleVote(habit.id);
    await actions.toggleVote(habit.id);
    expect(await db.votes.count()).toBe(1);
    await actions.toggleHabit(habit.id, 2);
    expect(await db.habitLogs.count()).toBe(0);
    expect(await db.votes.count()).toBe(0);
  });
  it("records page progress and corrections without losing the reading history", async () => {
    await actions.addBook({ title: "A book", author: "Someone", totalPages: 100 });
    const book = (await db.books.toArray())[0];
    await actions.logReading(book.id, 40);
    await actions.logReading(book.id, 25);
    expect((await db.books.get(book.id))?.currentPage).toBe(25);
    expect((await db.readingLogs.toArray()).map((log) => log.delta)).toEqual([40, -15]);
    await actions.logReading(book.id, 100);
    expect((await db.books.get(book.id))?.status).toBe("finished");
  });
  it("links goals to live book progress and tracks manual milestones", async () => {
    await actions.addBook({ title: "A book", author: "", totalPages: 200 });
    const book = (await db.books.toArray())[0];
    await actions.addGoal({ title: "Finish reading", source: "book", sourceId: book.id, target: 200, unit: "pages", startValue: 0 });
    await actions.addGoal({ title: "Write notes", source: "manual", target: 10, unit: "notes", startValue: 2 });
    await actions.logReading(book.id, 60);
    const goals = await db.goals.toArray();
    await actions.addGoalProgress(goals.find((goal) => goal.source === "manual")!.id, 3);
    const data = await loadData();
    expect(goalProgress(goals.find((goal) => goal.source === "book")!, data)).toBe(60);
    expect(goalProgress(goals.find((goal) => goal.source === "manual")!, data)).toBe(5);
  });
  it("reconciles an expired timer once after the page has been away", async () => {
    await actions.startTimer(60, "focus", "Reading");
    await db.timer.update("current", { startedAt: new Date(Date.now() - 70_000).toISOString() });
    await actions.reconcileTimer();
    await actions.reconcileTimer();
    expect(await db.timer.count()).toBe(0);
    expect(await db.focusSessions.count()).toBe(1);
    expect((await db.focusSessions.toArray())[0].elapsedSeconds).toBe(60);
  });
  it("uses a stable daily identity for habit logs", () => {
    expect(dateKey(new Date(2026, 11, 8))).toBe("2026-12-08");
  });
});
