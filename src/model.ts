export type NavItem = "Today" | "Focus" | "Library" | "Identity" | "Analytics";

export interface Identity { id: string; name: string; description: string; featured: boolean; archived: boolean; createdAt: string }
export interface Habit {
  id: string; title: string; cue: string; identityId?: string; minimum: number; unit: string;
  frequency: "daily" | "weekdays"; createdAt: string; archived: boolean;
}
export interface HabitLog { id: string; habitId: string; date: string; value: number; at: string }
export interface Vote { id: string; habitId: string; identityId: string; date: string; at: string }
export interface Book {
  id: string; title: string; author: string; totalUnits: number; currentUnit: number; unit: "chapters" | "pages";
  startedAt: string; finishedAt?: string; status: "reading" | "finished" | "paused";
}
export interface ReadingLog { id: string; bookId: string; date: string; fromUnit: number; toUnit: number; delta: number; unit: "chapters" | "pages"; at: string }
export interface Goal {
  id: string; title: string; source: "manual" | "book" | "focus" | "habit"; sourceId?: string;
  target: number; unit: string; startValue: number; dueDate?: string; createdAt: string; archived: boolean;
}
export interface GoalEntry { id: string; goalId: string; delta: number; date: string; note: string; at: string }
export interface FocusSession { id: string; startedAt: string; endedAt: string; elapsedSeconds: number; label: string }
export interface TimerState {
  id: "current"; mode: "focus" | "break"; status: "running" | "paused";
  durationSeconds: number; remainingSeconds: number; startedAt: string; label: string;
}

export interface AppData {
  identities: Identity[]; habits: Habit[]; habitLogs: HabitLog[]; votes: Vote[];
  books: Book[]; readingLogs: ReadingLog[]; goals: Goal[]; goalEntries: GoalEntry[];
  focusSessions: FocusSession[]; timer?: TimerState;
}
