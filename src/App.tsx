import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { AiDrawer } from './components/AiDrawer';
import { AppLayout } from './components/AppLayout';
import { OnboardingModal } from './components/OnboardingModal';
import { formatLongDate, TRANSLATIONS } from './i18n';
import { CalendarJournalPage } from './pages/CalendarJournalPage';
import { NotesPage } from './pages/NotesPage';
import { SettingsPage } from './pages/SettingsPage';
import { AiJournalAction, PROVIDER_MODELS, sendAiMessage } from './services/ai';
import {
  deleteDropboxPath,
  handleDropboxOAuthCallback,
  normalizeFolderPath,
  pullAllFromDropbox,
  saveDayToDropbox,
  saveMetaToDropbox,
  saveNoteToDropbox,
} from './services/dropbox';
import {
  ChatMessage,
  DayRecord,
  JournalSettings,
  JournalStoreData,
  Language,
  NavTab,
  NoteRecord,
  ReminderItem,
} from './types';
import { currentTimeHHMM, todayIso } from './utils/dates';
import { slugifyFilename, sortEntriesChronologically } from './utils/markdown';
import { playGentleChime, sendBrowserNotification } from './utils/reminders';

const STORAGE_KEY = 'calm_journal_store_v1';
const CHAT_STORAGE_KEY = 'calm_journal_chat_v1';

function createDefaultStore(): JournalStoreData {
  return {
    settings: {
      journalName: 'Calm Journal',
      journalSubtitle: 'health & stillness',
      language: 'en', // English default as requested
      onboardingDone: false,
      soundEnabled: true,
      ai: {
        provider: 'gemini',
        model: PROVIDER_MODELS.gemini[0],
        apiKeys: {},
      },
      dropbox: {
        appKey: import.meta.env.VITE_DROPBOX_APP_KEY || '',
        folderPath: '/CalmJournal',
      },
    },
    days: {},
    notes: [],
    reminders: [],
  };
}

function loadStore(): JournalStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStore();
    const parsed = JSON.parse(raw) as Partial<JournalStoreData>;
    const def = createDefaultStore();
    return {
      settings: {
        ...def.settings,
        ...(parsed.settings || {}),
        ai: {
          ...def.settings.ai,
          ...(parsed.settings?.ai || {}),
          apiKeys: { ...(parsed.settings?.ai?.apiKeys || {}) },
        },
        dropbox: {
          ...def.settings.dropbox,
          ...(parsed.settings?.dropbox || {}),
          appKey: parsed.settings?.dropbox?.appKey || def.settings.dropbox.appKey,
        },
      },
      days: parsed.days || {},
      notes: parsed.notes || [],
      reminders: parsed.reminders || [],
    };
  } catch {
    return createDefaultStore();
  }
}

function loadChat(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [store, setStore] = useState<JournalStoreData>(loadStore);
  const [activeTab, setActiveTab] = useState<NavTab>('calendar');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const [aiOpen, setAiOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1140 : false
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(loadChat);
  const [aiSending, setAiSending] = useState(false);
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [toast, setToast] = useState<string | null>(null);

  const storeRef = useRef(store);
  storeRef.current = store;

  const t = TRANSLATIONS[store.settings.language];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  // Persist locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatMessages.slice(-40)));
    } catch {
      // ignore
    }
  }, [chatMessages]);

  // Keep document title & lang synced globally
  useEffect(() => {
    document.title = store.settings.journalName || t.appDefaultName;
    document.documentElement.lang = store.settings.language;
  }, [store.settings.journalName, store.settings.language, t.appDefaultName]);

  // Helper to sync from Dropbox
  const syncFromDropbox = useCallback(async () => {
    const dbx = storeRef.current.settings.dropbox;
    if (!dbx.accessToken) return;
    setSyncState('syncing');
    try {
      const pulled = await pullAllFromDropbox(dbx);
      setStore((prev) => {
        const mergedDays = { ...prev.days, ...pulled.days };
        const noteMap = new Map<string, NoteRecord>();
        for (const n of prev.notes) noteMap.set(n.id, n);
        for (const n of pulled.notes) noteMap.set(n.id, n);

        return {
          ...prev,
          settings: {
            ...prev.settings,
            journalName: pulled.meta?.journalName || prev.settings.journalName,
            journalSubtitle: pulled.meta?.journalSubtitle ?? prev.settings.journalSubtitle,
            dropbox: {
              ...prev.settings.dropbox,
              ...(pulled.updatedToken || {}),
              lastSyncedAt: new Date().toISOString(),
            },
          },
          days: mergedDays,
          notes: Array.from(noteMap.values()).sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
          ),
          reminders: pulled.meta?.reminders ?? prev.reminders,
        };
      });
      setSyncState('synced');
    } catch (err) {
      setSyncState('error');
      showToast(err instanceof Error ? err.message : 'Dropbox sync failed');
    }
  }, [showToast]);

  // Handle Dropbox OAuth PKCE return once on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.get('code') && !params.get('error')) {
      if (storeRef.current.settings.dropbox.accessToken) {
        syncFromDropbox();
      }
      return;
    }

    (async () => {
      try {
        const result = await handleDropboxOAuthCallback(storeRef.current.settings.dropbox.appKey);
        if (result) {
          setStore((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              dropbox: {
                ...prev.settings.dropbox,
                ...result,
              },
            },
          }));
          setTimeout(() => {
            syncFromDropbox();
          }, 150);
          showToast('Dropbox connected!');
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Dropbox sign-in error');
      }
    })();
  }, [syncFromDropbox, showToast]);

  // Push helpers (debounced per entity)
  const dayTimerRef = useRef<number | null>(null);
  const pushDayToDropbox = useCallback((day: DayRecord) => {
    const dbx = storeRef.current.settings.dropbox;
    if (!dbx.accessToken) return;
    if (dayTimerRef.current) window.clearTimeout(dayTimerRef.current);
    dayTimerRef.current = window.setTimeout(async () => {
      setSyncState('syncing');
      try {
        const updated = await saveDayToDropbox(storeRef.current.settings.dropbox, day);
        if (updated) {
          setStore((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              dropbox: { ...prev.settings.dropbox, ...updated },
            },
          }));
        }
        setSyncState('synced');
      } catch {
        setSyncState('error');
      }
    }, 650);
  }, []);

  const noteTimerRef = useRef<number | null>(null);
  const pushNoteToDropbox = useCallback((note: NoteRecord) => {
    const dbx = storeRef.current.settings.dropbox;
    if (!dbx.accessToken) return;
    if (noteTimerRef.current) window.clearTimeout(noteTimerRef.current);
    noteTimerRef.current = window.setTimeout(async () => {
      setSyncState('syncing');
      try {
        const updated = await saveNoteToDropbox(storeRef.current.settings.dropbox, note);
        if (updated) {
          setStore((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              dropbox: { ...prev.settings.dropbox, ...updated },
            },
          }));
        }
        setSyncState('synced');
      } catch {
        setSyncState('error');
      }
    }, 650);
  }, []);

  const metaTimerRef = useRef<number | null>(null);
  const pushMetaToDropbox = useCallback(
    (meta: { journalName: string; journalSubtitle: string; reminders: ReminderItem[] }) => {
      const dbx = storeRef.current.settings.dropbox;
      if (!dbx.accessToken) return;
      if (metaTimerRef.current) window.clearTimeout(metaTimerRef.current);
      metaTimerRef.current = window.setTimeout(async () => {
        setSyncState('syncing');
        try {
          await saveMetaToDropbox(storeRef.current.settings.dropbox, meta);
          setSyncState('synced');
        } catch {
          setSyncState('error');
        }
      }, 650);
    },
    []
  );

  // Reminder ticker (checks every 15s for browser notification + warm sound chime)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const nowTime = currentTimeHHMM();
      const today = todayIso();
      const currentStore = storeRef.current;

      const due = currentStore.reminders.filter(
        (r) => r.enabled && r.time === nowTime && r.lastTriggeredDate !== today
      );
      if (due.length === 0) return;

      const tr = TRANSLATIONS[currentStore.settings.language];
      for (const rem of due) {
        if (currentStore.settings.soundEnabled && rem.sound) {
          playGentleChime();
        }
        sendBrowserNotification(
          `${currentStore.settings.journalName || tr.appDefaultName}: ${rem.title}`,
          tr.reminderNotificationBody
        );
        showToast(`🔔 ${rem.time} — ${rem.title}`);
      }

      setStore((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) => {
          const hit = due.find((d) => d.id === r.id);
          if (!hit) return r;
          return {
            ...r,
            lastTriggeredDate: today,
            enabled: r.repeatDaily ? true : false,
          };
        }),
      }));
    }, 15_000);

    return () => window.clearInterval(interval);
  }, [showToast]);

  // Derived current day record
  const currentDay: DayRecord = useMemo(() => {
    return (
      store.days[selectedDate] || {
        date: selectedDate,
        summary: '',
        badges: [],
        entries: [],
        updatedAt: new Date().toISOString(),
      }
    );
  }, [store.days, selectedDate]);

  // Mutations
  const handleUpdateDay = useCallback(
    (day: DayRecord) => {
      setStore((prev) => ({
        ...prev,
        days: {
          ...prev.days,
          [day.date]: day,
        },
      }));
      pushDayToDropbox(day);
    },
    [pushDayToDropbox]
  );

  const handleSaveNote = useCallback(
    (note: NoteRecord) => {
      setStore((prev) => {
        const exists = prev.notes.some((n) => n.id === note.id);
        const nextNotes = exists
          ? prev.notes.map((n) => (n.id === note.id ? note : n))
          : [note, ...prev.notes];
        return { ...prev, notes: nextNotes };
      });
      pushNoteToDropbox(note);
    },
    [pushNoteToDropbox]
  );

  const handleDeleteNote = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
    if (storeRef.current.settings.dropbox.accessToken) {
      deleteDropboxPath(
        storeRef.current.settings.dropbox,
        `/notes/${slugifyFilename(id)}.md`
      );
    }
  }, []);

  const handleAddReminder = useCallback(
    (rem: Omit<ReminderItem, 'id'>) => {
      const created: ReminderItem = { ...rem, id: crypto.randomUUID() };
      setStore((prev) => {
        const reminders = [...prev.reminders, created].sort((a, b) =>
          a.time.localeCompare(b.time)
        );
        pushMetaToDropbox({
          journalName: prev.settings.journalName,
          journalSubtitle: prev.settings.journalSubtitle,
          reminders,
        });
        return { ...prev, reminders };
      });
    },
    [pushMetaToDropbox]
  );

  const handleToggleReminder = useCallback(
    (id: string) => {
      setStore((prev) => {
        const reminders = prev.reminders.map((r) =>
          r.id === id ? { ...r, enabled: !r.enabled } : r
        );
        pushMetaToDropbox({
          journalName: prev.settings.journalName,
          journalSubtitle: prev.settings.journalSubtitle,
          reminders,
        });
        return { ...prev, reminders };
      });
    },
    [pushMetaToDropbox]
  );

  const handleDeleteReminder = useCallback(
    (id: string) => {
      setStore((prev) => {
        const reminders = prev.reminders.filter((r) => r.id !== id);
        pushMetaToDropbox({
          journalName: prev.settings.journalName,
          journalSubtitle: prev.settings.journalSubtitle,
          reminders,
        });
        return { ...prev, reminders };
      });
    },
    [pushMetaToDropbox]
  );

  const handleUpdateSettings = useCallback(
    (updater: (prev: JournalSettings) => JournalSettings) => {
      setStore((prev) => {
        const nextSettings = updater(prev.settings);
        if (
          nextSettings.journalName !== prev.settings.journalName ||
          nextSettings.journalSubtitle !== prev.settings.journalSubtitle
        ) {
          pushMetaToDropbox({
            journalName: nextSettings.journalName,
            journalSubtitle: nextSettings.journalSubtitle,
            reminders: prev.reminders,
          });
        }
        return { ...prev, settings: nextSettings };
      });
    },
    [pushMetaToDropbox]
  );

  const handleChangeLanguage = useCallback((lang: Language) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, language: lang },
    }));
  }, []);

  const handleDisconnectDropbox = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        dropbox: {
          ...prev.settings.dropbox,
          accessToken: undefined,
          refreshToken: undefined,
          expiresAt: undefined,
          accountName: undefined,
          accountEmail: undefined,
        },
      },
    }));
    setSyncState('idle');
  }, []);

  const applyAiActions = useCallback(
    (actions: AiJournalAction[]): string | undefined => {
      if (actions.length === 0) return undefined;
      const summaryParts: string[] = [];

      for (const action of actions) {
        if (action.type === 'add_entry') {
          const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(action.date) ? action.date : selectedDate;
          const existing: DayRecord = storeRef.current.days[targetDate] || {
            date: targetDate,
            summary: '',
            badges: [],
            entries: [],
            updatedAt: new Date().toISOString(),
          };
          const updated: DayRecord = {
            ...existing,
            entries: sortEntriesChronologically([
              ...existing.entries,
              {
                id: crypto.randomUUID(),
                time: action.time || currentTimeHHMM(),
                category: action.category || 'note',
                text: action.text,
              },
            ]),
            updatedAt: new Date().toISOString(),
          };
          handleUpdateDay(updated);
          summaryParts.push(`${updated.date} • ${action.time}`);
        } else if (action.type === 'update_summary') {
          const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(action.date) ? action.date : selectedDate;
          const existing: DayRecord = storeRef.current.days[targetDate] || {
            date: targetDate,
            summary: '',
            badges: [],
            entries: [],
            updatedAt: new Date().toISOString(),
          };
          handleUpdateDay({
            ...existing,
            summary: action.summary,
            updatedAt: new Date().toISOString(),
          });
          summaryParts.push(targetDate);
        } else if (action.type === 'add_reminder') {
          handleAddReminder({
            title: action.title,
            time: action.time,
            repeatDaily: Boolean(action.repeatDaily),
            enabled: true,
            sound: true,
          });
          summaryParts.push(`🔔 ${action.time}`);
        } else if (action.type === 'save_note') {
          handleSaveNote({
            id: slugifyFilename(action.title) || `note-${Date.now()}`,
            title: action.title,
            category: action.category || 'general',
            content: action.content,
            updatedAt: new Date().toISOString(),
          });
          summaryParts.push(action.title);
        }
      }

      return summaryParts.length > 0 ? `${t.aiSavedBadge}: ${summaryParts.join(', ')}` : undefined;
    },
    [handleAddReminder, handleSaveNote, handleUpdateDay, selectedDate, t.aiSavedBadge]
  );

  const handleSendAiMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setAiSending(true);

    try {
      const result = await sendAiMessage({
        config: storeRef.current.settings.ai,
        history: chatMessages,
        userText: text,
        selectedDate,
        days: storeRef.current.days,
        notes: storeRef.current.notes,
        lang: storeRef.current.settings.language,
      });

      const savedLabel = applyAiActions(result.actions);
      const botMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: result.reply,
        timestamp: new Date().toISOString(),
        savedAction: savedLabel,
      };
      setChatMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const botErr: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: err instanceof Error ? err.message : String(err),
        timestamp: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, botErr]);
    } finally {
      setAiSending(false);
    }
  };

  // Consistent page title & subtitle passed to the shared global header
  const headerMeta = useMemo(() => {
    if (activeTab === 'calendar') {
      return {
        title: t.calendarTitle,
        subtitle: formatLongDate(selectedDate, store.settings.language),
      };
    }
    if (activeTab === 'notes') {
      return {
        title: t.notesTitle,
        subtitle: t.notesSubtitle,
      };
    }
    return {
      title: t.settingsTitle,
      subtitle: t.settingsSubtitle,
    };
  }, [activeTab, selectedDate, store.settings.language, t]);

  return (
    <>
      {!store.settings.onboardingDone && (
        <OnboardingModal
          initialName={store.settings.journalName}
          initialFolder={normalizeFolderPath(store.settings.dropbox.folderPath)}
          language={store.settings.language}
          onChangeLanguage={handleChangeLanguage}
          onComplete={(journalName, folderPath) => {
            handleUpdateSettings((prev) => ({
              ...prev,
              journalName,
              onboardingDone: true,
              dropbox: {
                ...prev.dropbox,
                folderPath: normalizeFolderPath(folderPath),
              },
            }));
          }}
          t={t}
        />
      )}

      <AppLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pageTitle={headerMeta.title}
        pageSubtitle={headerMeta.subtitle}
        journalName={store.settings.journalName}
        journalSubtitle={store.settings.journalSubtitle}
        language={store.settings.language}
        onChangeLanguage={handleChangeLanguage}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen((v) => !v)}
        dropbox={store.settings.dropbox}
        syncState={syncState}
        onSyncNow={syncFromDropbox}
        t={t}
        aiDrawer={
          <AiDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            aiConfig={store.settings.ai}
            messages={chatMessages}
            sending={aiSending}
            onSend={handleSendAiMessage}
            onClearChat={() => setChatMessages([])}
            onOpenSettings={() => {
              setActiveTab('settings');
              if (window.innerWidth <= 1080) setAiOpen(false);
            }}
            t={t}
          />
        }
      >
        {activeTab === 'calendar' && (
          <CalendarJournalPage
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            days={store.days}
            currentDay={currentDay}
            onUpdateDay={handleUpdateDay}
            reminders={store.reminders}
            onAddReminder={handleAddReminder}
            onToggleReminder={handleToggleReminder}
            onDeleteReminder={handleDeleteReminder}
            journalName={store.settings.journalName}
            language={store.settings.language}
            t={t}
          />
        )}

        {activeTab === 'notes' && (
          <NotesPage
            notes={store.notes}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            t={t}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            settings={store.settings}
            onUpdateSettings={handleUpdateSettings}
            onSyncNow={syncFromDropbox}
            onDisconnectDropbox={handleDisconnectDropbox}
            syncState={syncState}
            t={t}
          />
        )}
      </AppLayout>

      {toast && (
        <div className="toast-banner" role="status">
          <Bell size={15} />
          <span>{toast}</span>
          <button
            type="button"
            style={{
              appearance: 'none',
              border: 'none',
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              display: 'inline-flex',
            }}
            onClick={() => setToast(null)}
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}
    </>
  );
};
