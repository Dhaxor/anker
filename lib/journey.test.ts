import { describe, expect, test } from "bun:test";
import { buildDailyJourney, CIVIC_LESSONS, daysUntil, lessonById } from "./journey";

describe("citizenship journey", () => {
  test("ships twelve substantial original lessons with official sources", () => {
    expect(CIVIC_LESSONS).toHaveLength(12);
    expect(new Set(CIVIC_LESSONS.map((lesson) => lesson.id)).size).toBe(12);
    for (const lesson of CIVIC_LESSONS) {
      expect(lesson.explanation).toHaveLength(2);
      expect(lesson.vocabulary.length).toBeGreaterThanOrEqual(2);
      expect(lesson.source.url.startsWith("https://")).toBe(true);
      expect(lessonById(lesson.id)?.title).toBe(lesson.title);
    }
  });

  test("builds a route that advances beyond completed lessons", () => {
    const first = buildDailyJourney({
      cards: {}, region: "Bayern", completedLessonIds: [], completedTaskIds: [], now: Date.UTC(2026, 7, 29),
    });
    const second = buildDailyJourney({
      cards: {}, region: "Bayern", completedLessonIds: [first.lesson.id], completedTaskIds: [first.practicalTask.id], now: Date.UTC(2026, 7, 29),
    });
    expect(second.lesson.id).not.toBe(first.lesson.id);
    expect(second.practicalTask.id).not.toBe(first.practicalTask.id);
  });

  test("increases daily questions in the final week", () => {
    const now = Date.UTC(2026, 7, 29);
    expect(daysUntil("2026-09-02", now)).toBe(5);
    expect(buildDailyJourney({ cards: {}, region: "Berlin", completedLessonIds: [], completedTaskIds: [], examDate: "2026-09-02", now }).questionCount).toBe(12);
  });
});
