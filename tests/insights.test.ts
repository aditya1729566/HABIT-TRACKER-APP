import { describe, expect, it } from "vitest";
import { addDays, generateWeeklyReport, habitWindow, isHabitDue, recoveryCandidates, reportableSundays, signalRelationships } from "@/habitInsights";
import type { AppData, Habit } from "@/model";

const empty = (): AppData => ({ identities: [], habits: [], habitLogs: [], recoveryLogs: [], weeklyReports: [], votes: [], books: [], readingLogs: [], goals: [], goalEntries: [], focusSessions: [], journalEntries: [] });
const habit = (id: string, frequency: Habit["frequency"] = "daily"): Habit => ({ id, title: id, cue: "After breakfast", minimum: 1, unit: "times", frequency, createdAt: "2026-11-01T12:00:00.000Z", archived: false });

describe("habit insights", () => {
  it("uses scheduled days for rolling rates and excludes archived intervals", () => {
    const data = empty();
    const weekdays = { ...habit("read", "weekdays"), inactivePeriods: [{ from: "2026-12-02", to: "2026-12-05" }] };
    data.habits.push(weekdays);
    data.habitLogs.push({ id: "read:2026-12-01", habitId: "read", date: "2026-12-01", value: 1, at: "2026-12-01T10:00:00.000Z" });
    expect(isHabitDue(weekdays, "2026-12-02")).toBe(false);
    expect(isHabitDue(weekdays, "2026-12-05")).toBe(false);
    const window = habitWindow(data, weekdays, "2026-12-07", 7);
    expect(window).toMatchObject({ due: 2, completed: 1, rate: 0.5 });
  });

  it("offers recovery after a missed scheduled day and does not inflate full completion", () => {
    const data = empty();
    data.habits.push({ ...habit("practice"), recoveryAction: "Sketch for two minutes" });
    const candidates = recoveryCandidates(data, "2026-12-08");
    expect(candidates).toHaveLength(1);
    expect(candidates[0].action).toBe("Sketch for two minutes");
    data.recoveryLogs.push({ id: "practice:2026-12-08", habitId: "practice", date: "2026-12-08", action: "Sketch for two minutes", obstacle: "time", at: "2026-12-08T12:00:00.000Z" });
    expect(habitWindow(data, data.habits[0], "2026-12-09", 2)).toMatchObject({ due: 2, completed: 0, recovered: 1, rate: 0 });
    expect(recoveryCandidates(data, "2026-12-09")).toHaveLength(0);
  });

  it("generates a Sunday review with real denominators, time and observed obstacles", () => {
    const data = empty();
    data.habits.push({ ...habit("Read"), recoveryAction: "Read one page" }, habit("Write", "weekdays"));
    for (const date of ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-06"]) data.habitLogs.push({ id: `Read:${date}`, habitId: "Read", date, value: 1, at: `${date}T12:00:00.000Z` });
    data.habitLogs.push({ id: "Write:2026-11-30", habitId: "Write", date: "2026-11-30", value: 1, at: "2026-11-30T12:00:00.000Z" });
    data.recoveryLogs.push({ id: "Read:2026-12-05", habitId: "Read", date: "2026-12-05", action: "Read one page", obstacle: "time", at: "2026-12-05T12:00:00.000Z" });
    data.focusSessions.push({ id: "focus", startedAt: "2026-12-03T11:00:00.000Z", endedAt: "2026-12-03T12:30:00.000Z", elapsedSeconds: 5400, label: "Writing" });
    data.readingLogs.push({ id: "reading", bookId: "book", date: "2026-12-04", fromUnit: 0, toUnit: 3, delta: 3, unit: "chapters", at: "2026-12-04T12:00:00.000Z" });
    const report = generateWeeklyReport(data, "2026-12-06", "2026-12-06T20:00:00.000Z");
    expect(report).toMatchObject({ weekStart: "2026-11-30", planned: 12, completed: 6, recoveries: 1, focusMinutes: 90, chapters: 3 });
    expect(report.focusByLabel).toEqual([{ label: "Writing", minutes: 90 }]);
    expect(report.obstacles).toEqual([{ label: "time", count: 1 }]);
    expect(report.recommendation).toContain("Write");
    expect(reportableSundays(data, new Date(2026, 11, 7, 9)).at(-1)).toBe("2026-12-06");
    expect(reportableSundays(data, new Date(2026, 11, 6, 19)).at(-1)).toBe("2026-11-29");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("shows associations only with enough overlapping, varying observations", () => {
    const data = empty();
    for (let index = 0; index < 7; index++) {
      const date = addDays("2026-12-08", index - 6);
      data.focusSessions.push({ id: `f-${index}`, startedAt: `${date}T10:00:00.000Z`, endedAt: `${date}T11:00:00.000Z`, elapsedSeconds: (index + 1) * 600, label: "Study" });
      data.readingLogs.push({ id: `r-${index}`, bookId: "book", date, fromUnit: 0, toUnit: index + 1, delta: index + 1, unit: "chapters", at: `${date}T12:00:00.000Z` });
      data.journalEntries.push({ date, body: "", ratings: { mood: index + 1 }, createdAt: `${date}T12:00:00.000Z`, updatedAt: `${date}T12:00:00.000Z` });
    }
    const related = signalRelationships(data, new Date(2026, 11, 8, 12), "mood");
    expect(related.map((item) => item.days)).toEqual([7, 7, 7]);
    expect(related.every((item) => item.coefficient !== null && item.coefficient > 0.9)).toBe(true);
    data.journalEntries.pop();
    expect(signalRelationships(data, new Date(2026, 11, 8, 12), "mood")[1].coefficient).toBeNull();
  });
});
