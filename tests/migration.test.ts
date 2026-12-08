import Dexie from "dexie";
import { expect, it } from "vitest";
import { db } from "@/db";
import * as actions from "@/actions";

it("clears the existing site database once, then keeps new progress", async () => {
  await db.delete();
  const previous = new Dexie("personal-practice-v1");
  previous.version(1).stores({
    identities: "id, name", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
    votes: "id, identityId, date", books: "id, status", readingLogs: "id, bookId, date",
    goals: "id, source, archived", goalEntries: "id, goalId, date",
    focusSessions: "id, endedAt", timer: "id",
  });
  previous.version(2).stores({ identities: "id, name, featured, archived", books: "id, status, unit", readingLogs: "id, bookId, date, unit" });
  await previous.open();
  await previous.table("identities").add({ id: "old-identity", name: "A reader", description: "", featured: true, archived: false, createdAt: "2026-01-01T00:00:00.000Z" });
  await previous.table("books").add({ id: "old-book", title: "Old book", author: "", totalUnits: 12, currentUnit: 4, unit: "chapters", startedAt: "2026-01-01T00:00:00.000Z", status: "reading" });
  await previous.table("readingLogs").add({ id: "old-log", bookId: "old-book", date: "2026-01-02", fromUnit: 0, toUnit: 4, delta: 4, unit: "chapters", at: "2026-01-02T00:00:00.000Z" });
  previous.close();

  await db.open();
  for (const table of db.tables) expect(await table.count(), `${table.name} was not cleared`).toBe(0);
  await actions.addIdentity("New start");
  db.close();
  await db.open();
  expect((await db.identities.toArray()).map((identity) => identity.name)).toEqual(["New start"]);
});

it("adds the journal store without clearing version 3 progress", async () => {
  await db.delete();
  const previous = new Dexie("personal-practice-v1");
  previous.version(3).stores({
    identities: "id, name, featured, archived", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
    votes: "id, identityId, date", books: "id, status, unit", readingLogs: "id, bookId, date, unit",
    goals: "id, source, archived", goalEntries: "id, goalId, date", focusSessions: "id, endedAt", timer: "id",
  });
  await previous.open();
  await previous.table("habits").add({ id: "saved-habit", title: "Read", cue: "", minimum: 1, unit: "chapters", frequency: "daily", createdAt: "2026-12-01T00:00:00.000Z", archived: false });
  previous.close();

  await db.open();
  expect((await db.habits.toArray()).map((habit) => habit.title)).toEqual(["Read"]);
  await actions.saveJournal({ date: "2025-01-01", body: "A note", ratings: { mood: 5 } });
  db.close();
  await db.open();
  expect(await db.habits.count()).toBe(1);
  expect((await db.journalEntries.get("2025-01-01"))?.body).toBe("A note");
});

it("adds recovery and report stores without clearing version 4 progress", async () => {
  await db.delete();
  const previous = new Dexie("personal-practice-v1");
  previous.version(4).stores({
    identities: "id, name, featured, archived", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
    votes: "id, identityId, date", books: "id, status, unit", readingLogs: "id, bookId, date, unit",
    goals: "id, source, archived", goalEntries: "id, goalId, date", focusSessions: "id, endedAt", timer: "id",
    journalEntries: "date, updatedAt",
  });
  await previous.open();
  await previous.table("journalEntries").add({ date: "2026-12-01", body: "Kept note", ratings: { mood: 6 }, createdAt: "2026-12-01T12:00:00.000Z", updatedAt: "2026-12-01T12:00:00.000Z" });
  previous.close();
  await db.open();
  expect((await db.journalEntries.get("2026-12-01"))?.body).toBe("Kept note");
  expect(await db.recoveryLogs.count()).toBe(0);
  expect(await db.weeklyReports.count()).toBe(0);
});
