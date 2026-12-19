import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { Translations } from '../i18n';
import { NoteCategory, NoteRecord } from '../types';

interface NotesPageProps {
  notes: NoteRecord[];
  onSaveNote: (note: NoteRecord) => void;
  onDeleteNote: (id: string) => void;
  t: Translations;
}

const NOTE_TONE: Record<NoteCategory, string> = {
  diet: 'peach',
  symptoms: 'lavender',
  tests: 'sage',
  general: 'honey',
};

export const NotesPage: React.FC<NotesPageProps> = ({
  notes,
  onSaveNote,
  onDeleteNote,
  t,
}) => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id || null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
    );
  }, [notes, query]);

  const activeNote = notes.find((n) => n.id === selectedId) || filtered[0] || null;

  const handleCreateNote = () => {
    const newNote: NoteRecord = {
      id: `note-${Date.now()}`,
      title: t.newNote,
      category: 'general',
      content: '',
      updatedAt: new Date().toISOString(),
    };
    onSaveNote(newNote);
    setSelectedId(newNote.id);
  };

  return (
    <div className="notes-layout">
      <div className="notes-list-col">
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-faint)',
              }}
            />
            <input
              type="text"
              className="input-soft"
              style={{ width: '100%', paddingLeft: 32 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchNotesPlaceholder}
            />
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateNote}>
            <Plus size={15} />
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="card">
            <p className="muted-text">{t.noNotesYet}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateNote}>
              <Plus size={14} />
              <span>{t.newNote}</span>
            </button>
          </div>
        ) : (
          filtered.map((note) => (
            <button
              key={note.id}
              type="button"
              className={`note-list-item ${activeNote?.id === note.id ? 'active' : ''}`}
              onClick={() => setSelectedId(note.id)}
            >
              <span
                className={`pill ${NOTE_TONE[note.category]}`}
                style={{ alignSelf: 'flex-start', fontSize: '0.7rem', padding: '2px 8px' }}
              >
                {t.noteCategories[note.category]}
              </span>
              <h4>{note.title || t.noteTitlePlaceholder}</h4>
              <p>{note.content || '—'}</p>
            </button>
          ))
        )}
      </div>

      <section className="card">
        {activeNote ? (
          <>
            <div className="card-header">
              <input
                type="text"
                className="input-soft"
                style={{ flex: 1, minWidth: 160, fontSize: '1rem', fontWeight: 800 }}
                value={activeNote.title}
                onChange={(e) =>
                  onSaveNote({
                    ...activeNote,
                    title: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                placeholder={t.noteTitlePlaceholder}
              />
              <select
                className="select-soft"
                value={activeNote.category}
                onChange={(e) =>
                  onSaveNote({
                    ...activeNote,
                    category: e.target.value as NoteCategory,
                    updatedAt: new Date().toISOString(),
                  })
                }
              >
                {(Object.keys(t.noteCategories) as NoteCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {t.noteCategories[cat]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={() => {
                  onDeleteNote(activeNote.id);
                  setSelectedId(null);
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
            <textarea
              className="textarea-soft"
              style={{ minHeight: 320 }}
              value={activeNote.content}
              onChange={(e) =>
                onSaveNote({
                  ...activeNote,
                  content: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder={t.noteContentPlaceholder}
            />
          </>
        ) : (
          <div style={{ padding: '24px 0', textAlign: 'center' }}>
            <p className="muted-text" style={{ marginBottom: 12 }}>
              {t.noNotesYet}
            </p>
            <button type="button" className="btn btn-primary" onClick={handleCreateNote}>
              <Plus size={15} />
              <span>{t.newNote}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
