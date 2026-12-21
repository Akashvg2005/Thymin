import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { formatReadableDate } from '../lib/date';
import { detectCrisisText } from '../lib/safety';
import { useData } from '../contexts/DataContext';
import type { JournalEntry } from '../types/domain';

export function JournalPage() {
  const { profile, journal, saveJournalEntry, deleteJournalEntry, openCrisis } =
    useData();
  const location = useLocation();
  const initialPrompt =
    (location.state as { prompt?: string } | null)?.prompt ?? '';

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState(initialPrompt ? 'Reflection' : '');
  const [body, setBody] = useState('');
  const [promptUsed, setPromptUsed] = useState(initialPrompt);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!profile?.consent.journalNotes) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center">
        <Lock className="mx-auto h-10 w-10 text-muted" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-medium text-ink">
          Journal is currently turned off
        </h1>
        <p className="mt-2 text-sm text-muted">
          You have journal note storage switched off in Privacy Settings. Turn it
          back on anytime if you want a private space to write.
        </p>
        <Link
          to="/settings"
          className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:opacity-90"
        >
          Open Privacy Settings
        </Link>
      </div>
    );
  }

  const filtered = journal.filter((entry) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.body.toLowerCase().includes(q)
    );
  });

  function startEdit(entry: JournalEntry) {
    setEditingId(entry.id);
    setTitle(entry.title);
    setBody(entry.body);
    setPromptUsed(entry.promptUsed ?? '');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(undefined);
    setTitle('');
    setBody('');
    setPromptUsed('');
    setError('');
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      setError('Write even one sentence before saving.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const flagged = detectCrisisText(body);
      await saveJournalEntry({
        id: editingId,
        title: title.trim() || 'Quiet note',
        body: body.trim(),
        promptUsed: promptUsed || undefined,
      });
      setEditingId(undefined);
      setTitle('');
      setBody('');
      setPromptUsed('');
      if (flagged) {
        openCrisis();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-medium text-ink sm:text-4xl">
          Private journal
        </h1>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
          <Lock className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          Never included in analytics or coach evaluation logs.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-3xl border border-line bg-surface p-6"
      >
        {promptUsed && (
          <div className="rounded-2xl bg-soft px-4 py-2.5 text-sm text-ink">
            <span className="font-semibold text-accent-text">Prompt: </span>
            {promptUsed}
          </div>
        )}

        <div>
          <label htmlFor="journal-title" className="sr-only">
            Entry title
          </label>
          <input
            id="journal-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            className="w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-sm font-medium text-ink placeholder:text-muted/75"
          />
        </div>

        <div>
          <label htmlFor="journal-body" className="sr-only">
            Journal note
          </label>
          <textarea
            id="journal-body"
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write freely. A sentence is plenty."
            className="w-full resize-y rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-ink placeholder:text-muted/75"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted">
            {editingId
              ? 'Editing saved entry.'
              : profile.consent.shareNotesWithCoach
                ? 'Check-in note sharing is ON, but full journal entries stay private here.'
                : 'Stored strictly for you.'}
          </span>
          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg px-4 py-2.5 text-sm font-medium text-ink hover:bg-soft"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:opacity-90 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving…' : editingId ? 'Update entry' : 'Save entry'}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-4">
        <div className="relative max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search journal entries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entries"
            className="w-full rounded-full border border-line bg-surface py-2 pl-10 pr-4 text-sm text-ink"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface/60 p-8 text-center text-sm text-muted">
            {journal.length === 0
              ? 'Your journal is empty—start whenever you feel like putting words down.'
              : 'No entries match your search.'}
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((entry) => (
              <li
                key={entry.id}
                className="rounded-2xl border border-line bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-medium text-ink">
                      {entry.title}
                    </h2>
                    <p className="text-xs text-muted">
                      {formatReadableDate(entry.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(entry)}
                      aria-label={`Edit journal entry ${entry.title}`}
                      className="rounded-xl p-2 text-muted hover:bg-soft hover:text-ink"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (editingId === entry.id) cancelEdit();
                        void deleteJournalEntry(entry.id);
                      }}
                      aria-label={`Delete journal entry ${entry.title}`}
                      className="rounded-xl p-2 text-muted hover:bg-danger-bg hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {entry.promptUsed && (
                  <p className="mt-2 text-xs italic text-muted">
                    “{entry.promptUsed}”
                  </p>
                )}
                <p className="mt-3 whitespace-pre-wrap text-sm text-ink">
                  {entry.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
