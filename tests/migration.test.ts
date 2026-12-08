import Dexie from "dexie";
import { expect, it } from "vitest";
import { db } from "@/db";

it("preserves old page based books and reading history during the version 2 upgrade", async () => {
  await db.delete();
  const legacy = new Dexie("personal-practice-v1");
  legacy.version(1).stores({
    identities: "id, name", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
    votes: "id, identityId, date", books: "id, status", readingLogs: "id, bookId, date",
    goals: "id, source, archived", goalEntries: "id, goalId, date",
    focusSessions: "id, endedAt", timer: "id",
  });
  await legacy.open();
  await legacy.table("identities").add({ id: "reader", name: "A reader", createdAt: "2026-01-01T00:00:00.000Z" });
  await legacy.table("books").add({ id: "book", title: "Old book", author: "", totalPages: 100, currentPage: 40, startedAt: "2026-01-01T00:00:00.000Z", status: "reading" });
  await legacy.table("readingLogs").add({ id: "log", bookId: "book", date: "2026-01-02", fromPage: 0, toPage: 40, delta: 40, at: "2026-01-02T00:00:00.000Z" });
  legacy.close();
  await db.open();
  expect(await db.books.get("book")).toMatchObject({ totalUnits: 100, currentUnit: 40, unit: "pages" });
  expect(await db.readingLogs.get("log")).toMatchObject({ fromUnit: 0, toUnit: 40, delta: 40, unit: "pages" });
  expect(await db.identities.get("reader")).toMatchObject({ featured: true, archived: false });
});
