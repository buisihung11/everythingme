import { useEffect, useState, type ReactNode } from "react";
import {
  applyNoteDraft,
  mutateNotes,
  NOTES_STORAGE_KEY,
  readNotes,
  type NoteDraft,
  type ReadingNote,
} from "@/lib/reading-notes";
import { NotesDialog } from "./NotesDialog";

import { NotesContext, type NotebookView } from "./ReadingNotesContext";

export function ReadingNotesProvider({ children }: { children: ReactNode }) {
  const [notes, setNotes] = useState<ReadingNote[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<NotebookView>(null);

  useEffect(() => {
    function refresh() {
      try {
        setNotes(readNotes(window.localStorage));
        setError(null);
      } catch {
        setError(
          "Your saved notes could not be read. Check browser storage access. Existing data has not been changed.",
        );
      }
      setReady(true);
    }
    refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === NOTES_STORAGE_KEY || event.key === null) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function persist(update: (current: ReadingNote[]) => ReadingNote[]) {
    try {
      setNotes(mutateNotes(window.localStorage, update));
      setError(null);
      return true;
    } catch {
      setError(
        "Changes could not be saved. Browser storage may be full or unavailable. Your draft is still here; please try again.",
      );
      return false;
    }
  }

  function saveNote(draft: NoteDraft, id?: string) {
    return persist((current) => applyNoteDraft(current, draft, { id }));
  }

  return (
    <NotesContext.Provider
      value={{
        notes,
        ready,
        error,
        openNotebook: (next = {}) => setView(next),
        saveNote,
        deleteNote: (id) =>
          persist((current) => current.filter((note) => note.id !== id)),
        removeHighlight: (id) =>
          persist((current) =>
            current.flatMap((note) => {
              if (note.id !== id) return [note];
              if (!note.body) return [];
              return [
                {
                  ...note,
                  anchor: null,
                  updatedAt: new Date().toISOString(),
                },
              ];
            }),
          ),
      }}
    >
      {children}
      {view && (
        <NotesDialog
          initialPostUrl={view.postUrl}
          initialDraft={view.draft}
          onClose={() => setView(null)}
        />
      )}
    </NotesContext.Provider>
  );
}
