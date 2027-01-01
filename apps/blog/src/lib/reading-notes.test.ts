import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyNoteDraft,
  mutateNotes,
  NOTES_STORAGE_KEY,
  readNotes,
  type ReadingNote,
} from "./reading-notes";

const note: ReadingNote = {
  id: "note-1",
  postUrl: "/blog/personal/story",
  postTitle: "A story",
  anchor: null,
  body: "Remember this",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
beforeEach(() => localStorage.clear());

describe("reading notes persistence", () => {
  it("persists notes across reads and preserves the latest notes from another tab", () => {
    expect(readNotes(localStorage)).toEqual([]);
    mutateNotes(localStorage, () => [note]);
    mutateNotes(localStorage, (current) => [
      ...current,
      { ...note, id: "note-2" },
    ]);
    expect(readNotes(localStorage).map((item) => item.id)).toEqual([
      "note-1",
      "note-2",
    ]);
  });
  it.each([
    "{broken",
    '{"version":2,"notes":[]}',
    JSON.stringify({
      version: 1,
      notes: [{ ...note, postUrl: "javascript:alert(1)" }],
    }),
  ])("preserves unreadable storage: %s", (raw) => {
    localStorage.setItem(NOTES_STORAGE_KEY, raw);
    expect(() => mutateNotes(localStorage, () => [note])).toThrow();
    expect(localStorage.getItem(NOTES_STORAGE_KEY)).toBe(raw);
  });
  it("propagates quota errors without claiming the note was saved", () => {
    const storage = {
      getItem: () => null,
      setItem: vi.fn(() => {
        throw new DOMException("Full", "QuotaExceededError");
      }),
    } as unknown as Storage;
    expect(() => mutateNotes(storage, () => [note])).toThrow("Full");
  });
  it("accepts known highlight colors and rejects unknown colors", () => {
    mutateNotes(localStorage, () => [{ ...note, color: "mint" }]);
    expect(readNotes(localStorage)[0].color).toBe("mint");

    localStorage.setItem(
      NOTES_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        notes: [{ ...note, color: "neon" }],
      }),
    );
    expect(() => readNotes(localStorage)).toThrow("Invalid reading notes");
  });
  it("updates and deletes only the requested note", () => {
    mutateNotes(localStorage, () => [note, { ...note, id: "note-2" }]);
    mutateNotes(localStorage, (current) =>
      current.map((item) =>
        item.id === note.id ? { ...item, body: "Updated" } : item,
      ),
    );
    expect(readNotes(localStorage)[0].body).toBe("Updated");
    mutateNotes(localStorage, (current) =>
      current.filter((item) => item.id !== note.id),
    );
    expect(readNotes(localStorage)).toEqual([{ ...note, id: "note-2" }]);
  });
});

const anchoredNote: ReadingNote = {
  ...note,
  anchor: { start: 0, end: 4, quote: "idea", prefix: "", suffix: "" },
  body: "",
  color: "yellow",
};

describe("applyNoteDraft", () => {
  it("creates a note with a stable id and timestamps when createId is provided", () => {
    const result = applyNoteDraft(
      [],
      {
        postUrl: note.postUrl,
        postTitle: note.postTitle,
        anchor: null,
        body: " Fresh ",
      },
      { now: "2026-06-01T00:00:00.000Z", createId: () => "new-id" },
    );
    expect(result).toEqual([
      {
        ...note,
        id: "new-id",
        body: "Fresh",
        createdAt: "2026-06-01T00:00:00.000Z",
        updatedAt: "2026-06-01T00:00:00.000Z",
      },
    ]);
  });

  it("does not duplicate highlights for the same passage", () => {
    const current = [anchoredNote];
    expect(
      applyNoteDraft(current, {
        postUrl: anchoredNote.postUrl,
        postTitle: anchoredNote.postTitle,
        anchor: anchoredNote.anchor,
        color: "yellow",
        body: "",
      }),
    ).toBe(current);
  });

  it("updates highlight color without appending empty body text", () => {
    const result = applyNoteDraft(
      [anchoredNote],
      {
        postUrl: anchoredNote.postUrl,
        postTitle: anchoredNote.postTitle,
        anchor: anchoredNote.anchor,
        color: "blue",
        body: "",
      },
      { now: "2026-06-02T00:00:00.000Z" },
    );
    expect(result).toHaveLength(1);
    expect(result[0].color).toBe("blue");
    expect(result[0].updatedAt).toBe("2026-06-02T00:00:00.000Z");
  });

  it("appends note text when the same passage is saved again", () => {
    const withBody = { ...anchoredNote, body: "First thought" };
    const result = applyNoteDraft(
      [withBody],
      {
        postUrl: withBody.postUrl,
        postTitle: withBody.postTitle,
        anchor: withBody.anchor,
        body: "Second thought",
      },
      { now: "2026-06-03T00:00:00.000Z" },
    );
    expect(result[0].body).toBe("First thought\n\nSecond thought");
  });

  it("throws when editing a note that was removed elsewhere", () => {
    expect(() =>
      applyNoteDraft(
        [note],
        { postUrl: note.postUrl, postTitle: note.postTitle, anchor: null, body: "x" },
        { id: "missing" },
      ),
    ).toThrow("Note removed in another tab");
  });
});
