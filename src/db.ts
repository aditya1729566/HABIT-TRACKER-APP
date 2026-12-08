import Dexie, { type EntityTable } from "dexie";
import type { AppData, Book, FocusSession, Goal, GoalEntry, Habit, HabitLog, Identity, JournalEntry, ReadingLog, RecoveryLog, TimerState, Vote, WeeklyReport } from "./model";

class PracticeDB extends Dexie {
  identities!: EntityTable<Identity, "id">;
  habits!: EntityTable<Habit, "id">;
  habitLogs!: EntityTable<HabitLog, "id">;
  recoveryLogs!: EntityTable<RecoveryLog, "id">;
  weeklyReports!: EntityTable<WeeklyReport, "weekEnd">;
  votes!: EntityTable<Vote, "id">;
  books!: EntityTable<Book, "id">;
  readingLogs!: EntityTable<ReadingLog, "id">;
  goals!: EntityTable<Goal, "id">;
  goalEntries!: EntityTable<GoalEntry, "id">;
  focusSessions!: EntityTable<FocusSession, "id">;
  journalEntries!: EntityTable<JournalEntry, "date">;
  timer!: EntityTable<TimerState, "id">;
  constructor() {
    super("personal-practice-v1");
    this.version(1).stores({
      identities: "id, name", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
      votes: "id, identityId, date", books: "id, status", readingLogs: "id, bookId, date",
      goals: "id, source, archived", goalEntries: "id, goalId, date",
      focusSessions: "id, endedAt", timer: "id",
    });
    this.version(2).stores({
      identities: "id, name, featured, archived",
      books: "id, status, unit",
      readingLogs: "id, bookId, date, unit",
    }).upgrade(async (tx) => {
      const identities = await tx.table("identities").toArray() as Array<{ id: string; createdAt: string }>;
      identities.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      for (const [index, identity] of identities.entries()) {
        await tx.table("identities").update(identity.id, { description: "", featured: index === 0, archived: false });
      }
      await tx.table("books").toCollection().modify((book: Record<string, unknown>) => {
        book.unit = "pages";
        book.totalUnits = book.totalPages;
        book.currentUnit = book.currentPage;
        delete book.totalPages;
        delete book.currentPage;
      });
      await tx.table("readingLogs").toCollection().modify((log: Record<string, unknown>) => {
        log.unit = "pages";
        log.fromUnit = log.fromPage;
        log.toUnit = log.toPage;
        delete log.fromPage;
        delete log.toPage;
      });
    });
    // One-time reset requested for the existing personal installation.
    // New records written after this upgrade are retained normally.
    this.version(3).stores({}).upgrade(async (tx) => {
      for (const name of ["identities", "habits", "habitLogs", "votes", "books", "readingLogs", "goals", "goalEntries", "focusSessions", "timer"]) {
        await tx.table(name).clear();
      }
    });
    this.version(4).stores({ journalEntries: "date, updatedAt" });
    this.version(5).stores({ recoveryLogs: "id, habitId, date", weeklyReports: "weekEnd" });
  }
}

export const db = new PracticeDB();

export async function loadData(): Promise<AppData> {
  const [identities, habits, habitLogs, recoveryLogs, weeklyReports, votes, books, readingLogs, goals, goalEntries, focusSessions, journalEntries, timer] = await Promise.all([
    db.identities.toArray(), db.habits.toArray(), db.habitLogs.toArray(), db.recoveryLogs.toArray(), db.weeklyReports.toArray(), db.votes.toArray(),
    db.books.toArray(), db.readingLogs.toArray(), db.goals.toArray(), db.goalEntries.toArray(),
    db.focusSessions.toArray(), db.journalEntries.toArray(), db.timer.get("current"),
  ]);
  return { identities, habits, habitLogs, recoveryLogs, weeklyReports, votes, books, readingLogs, goals, goalEntries, focusSessions, journalEntries, timer };
}

export async function exportData(): Promise<string> {
  const data = await loadData();
  return JSON.stringify({ format: "personal-practice", version: 4, exportedAt: new Date().toISOString(), data }, null, 2);
}

export async function clearData(): Promise<void> { await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); }); }
