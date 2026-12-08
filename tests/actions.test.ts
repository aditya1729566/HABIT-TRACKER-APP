import { beforeEach, describe, expect, it } from "vitest";
import { db, clearData, loadData } from "@/db";
import * as actions from "@/actions";
import { activityForDate, activityStreak, dateKey } from "@/metrics";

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
