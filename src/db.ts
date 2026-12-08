import Dexie, { type EntityTable } from "dexie";
import type { AppData, Book, FocusSession, Goal, GoalEntry, Habit, HabitLog, Identity, ReadingLog, TimerState, Vote } from "./model";

class PracticeDB extends Dexie {
  identities!: EntityTable<Identity, "id">;
  habits!: EntityTable<Habit, "id">;
  habitLogs!: EntityTable<HabitLog, "id">;
  votes!: EntityTable<Vote, "id">;
  books!: EntityTable<Book, "id">;
  readingLogs!: EntityTable<ReadingLog, "id">;
  goals!: EntityTable<Goal, "id">;
  goalEntries!: EntityTable<GoalEntry, "id">;
  focusSessions!: EntityTable<FocusSession, "id">;
  timer!: EntityTable<TimerState, "id">;
  constructor() {
    super("personal-practice-v1");
    this.version(1).stores({
      identities: "id, name", habits: "id, identityId, archived", habitLogs: "id, habitId, date",
      votes: "id, identityId, date", books: "id, status", readingLogs: "id, bookId, date",
      goals: "id, source, archived", goalEntries: "id, goalId, date",
      focusSessions: "id, endedAt", timer: "id",
    });
  }
}

export const db = new PracticeDB();

export async function loadData(): Promise<AppData> {
  const [identities, habits, habitLogs, votes, books, readingLogs, goals, goalEntries, focusSessions, timer] = await Promise.all([
    db.identities.toArray(), db.habits.toArray(), db.habitLogs.toArray(), db.votes.toArray(),
    db.books.toArray(), db.readingLogs.toArray(), db.goals.toArray(), db.goalEntries.toArray(),
    db.focusSessions.toArray(), db.timer.get("current"),
  ]);
  return { identities, habits, habitLogs, votes, books, readingLogs, goals, goalEntries, focusSessions, timer };
}

export async function exportData(): Promise<string> {
  const data = await loadData();
  return JSON.stringify({ format: "personal-practice", version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export async function clearData(): Promise<void> { await db.transaction("rw", db.tables, async () => { for (const table of db.tables) await table.clear(); }); }
