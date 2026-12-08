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
