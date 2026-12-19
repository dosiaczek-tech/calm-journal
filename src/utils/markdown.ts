import { DayRecord, EntryCategory, JournalEntry, NoteCategory, NoteRecord, TreatmentBadge } from '../types';

const VALID_ENTRY_CATEGORIES: EntryCategory[] = ['meal', 'medication', 'symptom', 'note'];
const VALID_NOTE_CATEGORIES: NoteCategory[] = ['diet', 'symptoms', 'tests', 'general'];
const VALID_TONES: TreatmentBadge['tone'][] = ['sage', 'honey', 'peach', 'lavender'];

export function sortEntriesChronologically(entries: JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => a.time.localeCompare(b.time));
}

export function serializeDayMarkdown(day: DayRecord): string {
  const lines: string[] = [];
  lines.push(`# ${day.date}`);
  lines.push('');

  if (day.badges.length > 0) {
    lines.push('## Trackers');
    for (const badge of day.badges) {
      lines.push(`- [${badge.tone}] ${badge.label} | Day ${badge.day}`);
    }
    lines.push('');
  }

  if (day.summary.trim()) {
    lines.push('## Summary');
    lines.push(day.summary.trim());
    lines.push('');
  }

  lines.push('## Entries');
  const sorted = sortEntriesChronologically(day.entries);
  for (const entry of sorted) {
    const cleanText = entry.text.replace(/\r?\n/g, ' \\n ');
    lines.push(`- ${entry.time} [${entry.category}] ${cleanText}`);
  }
  lines.push('');
  return lines.join('\n');
}

export function parseDayMarkdown(date: string, raw: string): DayRecord {
  const badges: TreatmentBadge[] = [];
  const entries: JournalEntry[] = [];
  const summaryLines: string[] = [];

  let section: 'none' | 'trackers' | 'summary' | 'entries' = 'none';

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^##\s+Trackers/i.test(trimmed)) {
      section = 'trackers';
      continue;
    }
    if (/^##\s+Summary/i.test(trimmed)) {
      section = 'summary';
      continue;
    }
    if (/^##\s+Entries/i.test(trimmed)) {
      section = 'entries';
      continue;
    }
    if (/^#\s+/.test(trimmed)) {
      continue;
    }

    if (section === 'trackers' && trimmed.startsWith('- ')) {
      const m = trimmed.match(/^-\s+(?:\[(\w+)\]\s+)?(.+?)\s*\|\s*Day\s+(\d+)$/i);
      if (m) {
        const tone = VALID_TONES.includes(m[1] as TreatmentBadge['tone'])
          ? (m[1] as TreatmentBadge['tone'])
          : 'sage';
        badges.push({
          id: crypto.randomUUID(),
          tone,
          label: m[2].trim(),
          day: Math.max(1, Number(m[3]) || 1),
        });
      }
    } else if (section === 'summary') {
      summaryLines.push(line);
    } else if (section === 'entries' && trimmed.startsWith('- ')) {
      const m = trimmed.match(/^-\s+(\d{1,2}:\d{2})\s+(?:\[(\w+)\]\s+)?(.*)$/);
      if (m) {
        const time = m[1].padStart(5, '0');
        const category = VALID_ENTRY_CATEGORIES.includes(m[2] as EntryCategory)
          ? (m[2] as EntryCategory)
          : 'note';
        const text = m[3].replace(/ \\n /g, '\n').trim();
        entries.push({
          id: crypto.randomUUID(),
          time,
          category,
          text,
        });
      }
    }
  }

  return {
    date,
    summary: summaryLines.join('\n').trim(),
    badges,
    entries: sortEntriesChronologically(entries),
    updatedAt: new Date().toISOString(),
  };
}

export function serializeNoteMarkdown(note: NoteRecord): string {
  return [
    '---',
    `id: ${note.id}`,
    `title: ${note.title.replace(/\r?\n/g, ' ')}`,
    `category: ${note.category}`,
    `updatedAt: ${note.updatedAt}`,
    '---',
    '',
    note.content,
    '',
  ].join('\n');
}

export function parseNoteMarkdown(filename: string, raw: string): NoteRecord {
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  let id = filename.replace(/\.md$/i, '');
  let title = id.replace(/[-_]+/g, ' ');
  let category: NoteCategory = 'general';
  let updatedAt = new Date().toISOString();
  let content = raw.trim();

  if (fmMatch) {
    const metaLines = fmMatch[1].split(/\r?\n/);
    for (const line of metaLines) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();
      if (key === 'id' && val) id = val;
      if (key === 'title' && val) title = val;
      if (key === 'category' && VALID_NOTE_CATEGORIES.includes(val as NoteCategory)) {
        category = val as NoteCategory;
      }
      if (key === 'updatedAt' && val) updatedAt = val;
    }
    content = fmMatch[2].trim();
  }

  return { id, title, category, content, updatedAt };
}

export function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'note'
  );
}
