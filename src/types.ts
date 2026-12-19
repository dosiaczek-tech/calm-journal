export type Language = 'en' | 'pl';

export type NavTab = 'calendar' | 'notes' | 'settings';

export type EntryCategory = 'meal' | 'medication' | 'symptom' | 'note';

export type NoteCategory = 'diet' | 'symptoms' | 'tests' | 'general';

export type AiProviderId = 'gemini' | 'grok' | 'claude' | 'chatgpt';

export interface JournalEntry {
  id: string;
  time: string; // HH:MM
  category: EntryCategory;
  text: string;
}

export interface TreatmentBadge {
  id: string;
  label: string;
  day: number;
  tone: 'sage' | 'honey' | 'peach' | 'lavender';
}

export interface DayRecord {
  date: string; // YYYY-MM-DD
  summary: string;
  badges: TreatmentBadge[];
  entries: JournalEntry[];
  updatedAt: string;
}

export interface NoteRecord {
  id: string;
  title: string;
  category: NoteCategory;
  content: string;
  updatedAt: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  time: string; // HH:MM
  repeatDaily: boolean;
  enabled: boolean;
  sound: boolean;
  lastTriggeredDate?: string; // YYYY-MM-DD
}

export interface AiConfig {
  provider: AiProviderId;
  model: string;
  apiKeys: Partial<Record<AiProviderId, string>>;
}

export interface DropboxConfig {
  appKey: string;
  folderPath: string; // e.g. /CalmJournal
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  accountName?: string;
  accountEmail?: string;
  lastSyncedAt?: string;
}

export interface JournalSettings {
  journalName: string;
  journalSubtitle: string;
  language: Language;
  onboardingDone: boolean;
  soundEnabled: boolean;
  ai: AiConfig;
  dropbox: DropboxConfig;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  savedAction?: string;
}

export interface JournalStoreData {
  settings: JournalSettings;
  days: Record<string, DayRecord>;
  notes: NoteRecord[];
  reminders: ReminderItem[];
}
