import { describe, expect, it } from "vitest";
import { FLASHCARDS, MEMORY_MAPS } from "./review";
import { lessonHref, VUE_STUDY_HOME, VUE_STUDY_LESSONS } from "./series";

describe("vue study series catalog", () => {
  const published = VUE_STUDY_LESSONS.filter(
    (lesson) => lesson.status === "published",
  );
  const memorySlugs = Object.keys(MEMORY_MAPS);
  const flashcardSlugs = Object.keys(FLASHCARDS);

  it("links each published lesson to review content and a canonical href", () => {
    for (const lesson of published) {
      expect(memorySlugs, `${lesson.slug} memory map`).toContain(lesson.slug);
      expect(flashcardSlugs, `${lesson.slug} flashcards`).toContain(
        lesson.slug,
      );
      expect(lessonHref(lesson.slug)).toBe(
        `${VUE_STUDY_HOME}/${lesson.slug}`,
      );
    }
  });

  it("keeps memory maps and flashcards aligned with lesson slugs only", () => {
    const publishedSlugs = new Set(published.map((lesson) => lesson.slug));
    for (const slug of memorySlugs) {
      expect(publishedSlugs.has(slug)).toBe(true);
      expect(MEMORY_MAPS[slug as keyof typeof MEMORY_MAPS].length).toBeGreaterThan(
        0,
      );
    }
    for (const slug of flashcardSlugs) {
      expect(publishedSlugs.has(slug)).toBe(true);
      expect(
        FLASHCARDS[slug as keyof typeof FLASHCARDS].length,
      ).toBeGreaterThan(0);
    }
  });

  it("uses unique lesson slugs", () => {
    const slugs = VUE_STUDY_LESSONS.map((lesson) => lesson.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});