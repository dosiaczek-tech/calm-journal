import { AiProviderId, EntryCategory, Language, NoteCategory } from './types';

export interface Translations {
  appDefaultName: string;
  appDefaultSubtitle: string;
  navCalendar: string;
  navNotes: string;
  navSettings: string;
  aiAssistant: string;
  dropboxSynced: string;
  dropboxSyncing: string;
  dropboxLocalOnly: string;
  dropboxError: string;
  syncNow: string;
  // Calendar / Journal page
  calendarTitle: string;
  todayBtn: string;
  showMonthCalendar: string;
  hideMonthCalendar: string;
  treatmentsTitle: string;
  addTreatment: string;
  copyPrevTreatments: string;
  treatmentPlaceholder: string;
  dayShort: string;
  dailySummaryTitle: string;
  dailySummaryPlaceholder: string;
  entriesTitle: string;
  noEntriesYet: string;
  quickAddPlaceholder: string;
  addBtn: string;
  editBtn: string;
  deleteBtn: string;
  saveBtn: string;
  cancelBtn: string;
  categories: Record<EntryCategory, string>;
  // Reminders
  remindersTitle: string;
  addReminder: string;
  reminderPlaceholder: string;
  quickTimer2h: string;
  quickTimer90m: string;
  dailyRepeat: string;
  onceToday: string;
  exportIcs: string;
  testSound: string;
  enableNotifications: string;
  notificationsAllowed: string;
  notificationsBlocked: string;
  reminderNotificationBody: string;
  noRemindersYet: string;
  // Notes page
  notesTitle: string;
  notesSubtitle: string;
  newNote: string;
  searchNotesPlaceholder: string;
  noteTitlePlaceholder: string;
  noteContentPlaceholder: string;
  noNotesYet: string;
  noteCategories: Record<NoteCategory, string>;
  // Settings page
  settingsTitle: string;
  settingsSubtitle: string;
  journalIdentityTitle: string;
  journalNameLabel: string;
  journalSubtitleLabel: string;
  dropboxSectionTitle: string;
  dropboxConnectedAs: string;
  dropboxNotConnected: string;
  dropboxAppKeyLabel: string;
  dropboxAppKeyHint: string;
  dropboxFolderLabel: string;
  dropboxFolderHint: string;
  dropboxConnectBtn: string;
  dropboxDisconnectBtn: string;
  dropboxRedirectLabel: string;
  aiSectionTitle: string;
  aiSectionDesc: string;
  aiProviderLabel: string;
  aiModelLabel: string;
  aiApiKeyLabel: string;
  aiApiKeyHint: string;
  aiGetKeyLink: string;
  aiTestBtn: string;
  aiTestSuccess: string;
  remindersSectionTitle: string;
  soundToggleLabel: string;
  // AI Drawer
  aiDrawerSubtitle: string;
  aiNotConnectedTitle: string;
  aiNotConnectedDesc: string;
  aiGoToSettings: string;
  aiInputPlaceholder: string;
  aiClearChat: string;
  aiSavedBadge: string;
  aiWelcomeMsg: string;
  aiThinking: string;
  // Onboarding
  onboardingTitle: string;
  onboardingSubtitle: string;
  onboardingNameLabel: string;
  onboardingFolderLabel: string;
  onboardingStartBtn: string;
  // Providers
  providers: Record<AiProviderId, { name: string; company: string; keyUrl: string }>;
  // Calendar weekday headers (Mon-Sun)
  weekdaysShort: string[];
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appDefaultName: 'Calm Journal',
    appDefaultSubtitle: 'health & stillness',
    navCalendar: 'Calendar / Journal',
    navNotes: 'Notes',
    navSettings: 'Settings',
    aiAssistant: 'AI Assistant',
    dropboxSynced: 'Dropbox synced',
    dropboxSyncing: 'Syncing Dropbox…',
    dropboxLocalOnly: 'Local browser mode',
    dropboxError: 'Dropbox sync issue',
    syncNow: 'Sync',
    calendarTitle: 'Calendar / Journal',
    todayBtn: 'Today',
    showMonthCalendar: 'Month view',
    hideMonthCalendar: 'Hide calendar',
    treatmentsTitle: 'Daily trackers & courses',
    addTreatment: 'Add tracker',
    copyPrevTreatments: 'Continue from yesterday (+1 day)',
    treatmentPlaceholder: 'e.g. Famotidine 40 mg (night)',
    dayShort: 'Day',
    dailySummaryTitle: 'Morning & daily summary',
    dailySummaryPlaceholder: 'How did you sleep? How do you feel today?',
    entriesTitle: 'Day timeline',
    noEntriesYet: 'No entries for this day yet. Add one below or tell your AI Assistant.',
    quickAddPlaceholder: 'Add an entry, e.g. 12:00 pear, 13:30 lunch…',
    addBtn: 'Add',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    saveBtn: 'Save',
    cancelBtn: 'Cancel',
    categories: {
      meal: 'Meal',
      medication: 'Med / Supp',
      symptom: 'Symptom',
      note: 'Note',
    },
    remindersTitle: 'Reminders & sound alerts',
    addReminder: 'Add reminder',
    reminderPlaceholder: 'e.g. Magnesium glycinate',
    quickTimer2h: '+2h timer',
    quickTimer90m: '+1.5h timer',
    dailyRepeat: 'Daily',
    onceToday: 'Today only',
    exportIcs: 'Phone (.ics)',
    testSound: 'Test chime',
    enableNotifications: 'Allow alerts',
    notificationsAllowed: 'Browser alerts on',
    notificationsBlocked: 'Blocked in browser',
    reminderNotificationBody: 'Time for your scheduled reminder in Calm Journal.',
    noRemindersYet: 'No reminders yet. Add a daily schedule or a quick +2h timer for spacing supplements.',
    notesTitle: 'Notes',
    notesSubtitle: 'Your reference pages synced with Dropbox',
    newNote: 'New note',
    searchNotesPlaceholder: 'Search notes…',
    noteTitlePlaceholder: 'Note title…',
    noteContentPlaceholder: 'Write freely in Markdown…',
    noNotesYet: 'No notes yet. Create one for safe meals, symptom patterns, or test results.',
    noteCategories: {
      diet: 'Diet',
      symptoms: 'Symptoms',
      tests: 'Tests',
      general: 'General',
    },
    settingsTitle: 'Settings',
    settingsSubtitle: 'Journal identity, Dropbox sync, AI agent & alerts',
    journalIdentityTitle: 'Your journal identity',
    journalNameLabel: 'Journal name',
    journalSubtitleLabel: 'Subtitle (optional)',
    dropboxSectionTitle: 'Dropbox connection',
    dropboxConnectedAs: 'Connected as',
    dropboxNotConnected: 'Not connected yet — entries are saved safely in this browser until you sign in.',
    dropboxAppKeyLabel: 'Dropbox App Key (OAuth PKCE)',
    dropboxAppKeyHint: 'Create a free Scoped App in Dropbox App Console, enable files.content.read & files.content.write, and paste your App Key here.',
    dropboxFolderLabel: 'Dropbox folder path',
    dropboxFolderHint: 'A dedicated folder where daily Markdown files & notes are stored (e.g. /CalmJournal).',
    dropboxConnectBtn: 'Sign in with Dropbox',
    dropboxDisconnectBtn: 'Disconnect Dropbox',
    dropboxRedirectLabel: 'Redirect URI to add in Dropbox Console:',
    aiSectionTitle: 'AI Assistant connection',
    aiSectionDesc: 'Choose your preferred AI provider. Your API key stays strictly in your browser and is only sent directly to your chosen provider.',
    aiProviderLabel: 'AI Provider',
    aiModelLabel: 'Model',
    aiApiKeyLabel: 'API Key',
    aiApiKeyHint: 'Stored locally in your browser only.',
    aiGetKeyLink: 'Get API key',
    aiTestBtn: 'Test connection',
    aiTestSuccess: 'Connection looks great!',
    remindersSectionTitle: 'Notifications & gentle chime',
    soundToggleLabel: 'Play gentle chime when a reminder triggers',
    aiDrawerSubtitle: 'Reads & writes your journal directly',
    aiNotConnectedTitle: 'Connect your AI agent',
    aiNotConnectedDesc: 'Sign in by choosing Gemini, Grok, Claude, or ChatGPT in Settings so the assistant can log entries and answer questions using your journal.',
    aiGoToSettings: 'Connect AI in Settings',
    aiInputPlaceholder: 'Log a meal, med, or ask a question…',
    aiClearChat: 'Clear',
    aiSavedBadge: 'Saved to journal',
    aiWelcomeMsg: 'Hi! Tell me what you ate, took, or felt — I can log it chronologically to the selected day and sync it to Dropbox.',
    aiThinking: 'Thinking…',
    onboardingTitle: 'Welcome to your journal',
    onboardingSubtitle: 'Give your space a name you love. You can connect Dropbox and AI anytime in Settings.',
    onboardingNameLabel: 'Name your journal',
    onboardingFolderLabel: 'Dropbox folder name',
    onboardingStartBtn: 'Start journaling',
    providers: {
      gemini: {
        name: 'Gemini',
        company: 'Google',
        keyUrl: 'https://aistudio.google.com/apikey',
      },
      grok: {
        name: 'Grok',
        company: 'xAI',
        keyUrl: 'https://console.x.ai/',
      },
      claude: {
        name: 'Claude',
        company: 'Anthropic',
        keyUrl: 'https://console.anthropic.com/settings/keys',
      },
      chatgpt: {
        name: 'ChatGPT',
        company: 'OpenAI',
        keyUrl: 'https://platform.openai.com/api-keys',
      },
    },
    weekdaysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  pl: {
    appDefaultName: 'Mój Dziennik',
    appDefaultSubtitle: 'zdrowie i spokój',
    navCalendar: 'Kalendarz / Dziennik',
    navNotes: 'Notatki',
    navSettings: 'Ustawienia',
    aiAssistant: 'Asystent AI',
    dropboxSynced: 'Dropbox zapisany',
    dropboxSyncing: 'Synchronizacja Dropbox…',
    dropboxLocalOnly: 'Tryb lokalny (przeglądarka)',
    dropboxError: 'Problem z Dropboxem',
    syncNow: 'Synchronizuj',
    calendarTitle: 'Kalendarz / Dziennik',
    todayBtn: 'Dzisiaj',
    showMonthCalendar: 'Widok miesiąca',
    hideMonthCalendar: 'Ukryj kalendarz',
    treatmentsTitle: 'Liczniki kuracji i leków',
    addTreatment: 'Dodaj licznik',
    copyPrevTreatments: 'Kontynuuj z wczoraj (+1 dzień)',
    treatmentPlaceholder: 'np. Famotydyna 40 mg (noc)',
    dayShort: 'Dzień',
    dailySummaryTitle: 'Podsumowanie nocy i dnia',
    dailySummaryPlaceholder: 'Jak minęła noc? Jak się dzisiaj czujesz?',
    entriesTitle: 'Wpisy z dnia',
    noEntriesYet: 'Brak wpisów na ten dzień. Dodaj wpis poniżej albo napisz do Asystenta AI.',
    quickAddPlaceholder: 'Dodaj wpis, np. 12:00 gruszka, 13:30 obiad…',
    addBtn: 'Dodaj',
    editBtn: 'Edytuj',
    deleteBtn: 'Usuń',
    saveBtn: 'Zapisz',
    cancelBtn: 'Anuluj',
    categories: {
      meal: 'Posiłek',
      medication: 'Lek / Supl.',
      symptom: 'Objaw',
      note: 'Notatka',
    },
    remindersTitle: 'Przypomnienia i dźwięk',
    addReminder: 'Dodaj przypomnienie',
    reminderPlaceholder: 'np. Glicynian magnezu',
    quickTimer2h: 'Minutnik +2h',
    quickTimer90m: 'Minutnik +1,5h',
    dailyRepeat: 'Codziennie',
    onceToday: 'Tylko dziś',
    exportIcs: 'Telefon (.ics)',
    testSound: 'Test dźwięku',
    enableNotifications: 'Włącz powiadomienia',
    notificationsAllowed: 'Powiadomienia włączone',
    notificationsBlocked: 'Zablokowane w przeglądarce',
    reminderNotificationBody: 'Czas na zaplanowane przypomnienie w Twoim dzienniku.',
    noRemindersYet: 'Brak przypomnień. Dodaj stałą godzinę lub szybki minutnik +2h (np. na odstęp magnezu od cynku).',
    notesTitle: 'Notatki',
    notesSubtitle: 'Twoje stałe notatki synchronizowane z Dropboxem',
    newNote: 'Nowa notatka',
    searchNotesPlaceholder: 'Szukaj w notatkach…',
    noteTitlePlaceholder: 'Tytuł notatki…',
    noteContentPlaceholder: 'Pisz swobodnie w Markdown…',
    noNotesYet: 'Brak notatek. Utwórz pierwszą np. na bezpieczne posiłki, wzorce objawów lub wyniki badań.',
    noteCategories: {
      diet: 'Dieta',
      symptoms: 'Objawy',
      tests: 'Badania',
      general: 'Ogólne',
    },
    settingsTitle: 'Ustawienia',
    settingsSubtitle: 'Nazwa dziennika, Dropbox, agent AI i przypomnienia',
    journalIdentityTitle: 'Nazwa Twojego dziennika',
    journalNameLabel: 'Nazwa dziennika',
    journalSubtitleLabel: 'Podtytuł (opcjonalnie)',
    dropboxSectionTitle: 'Połączenie z Dropboxem',
    dropboxConnectedAs: 'Połączono jako',
    dropboxNotConnected: 'Jeszcze nie połączono — wpisy zapisują się bezpiecznie w przeglądarce, dopóki się nie zalogujesz.',
    dropboxAppKeyLabel: 'Dropbox App Key (OAuth PKCE)',
    dropboxAppKeyHint: 'Utwórz darmową aplikację w Dropbox App Console z uprawnieniami files.content.read i files.content.write i wklej tu App Key.',
    dropboxFolderLabel: 'Folder zapisu na Dropboxie',
    dropboxFolderHint: 'Nowy dedykowany folder na Twoje dzienne pliki Markdown i notatki (np. /CalmJournal).',
    dropboxConnectBtn: 'Zaloguj przez Dropbox',
    dropboxDisconnectBtn: 'Rozłącz Dropboxa',
    dropboxRedirectLabel: 'Adres Redirect URI do wpisania w Dropbox Console:',
    aiSectionTitle: 'Połączenie z agentem AI',
    aiSectionDesc: 'Wybierz swojego agenta AI. Klucz API zostaje wyłącznie w Twojej przeglądarce i jest wysyłany bezpośrednio tylko do wybranego dostawcy.',
    aiProviderLabel: 'Dostawca AI',
    aiModelLabel: 'Model',
    aiApiKeyLabel: 'Klucz API',
    aiApiKeyHint: 'Zapisywany wyłącznie lokalnie w Twojej przeglądarce.',
    aiGetKeyLink: 'Pobierz klucz API',
    aiTestBtn: 'Testuj połączenie',
    aiTestSuccess: 'Połączenie działa poprawnie!',
    remindersSectionTitle: 'Powiadomienia i delikatny dzwonek',
    soundToggleLabel: 'Odtwarzaj delikatny dźwięk przy przypomnieniu',
    aiDrawerSubtitle: 'Czyta i dopisuje wpisy w dzienniku',
    aiNotConnectedTitle: 'Podłącz swojego agenta AI',
    aiNotConnectedDesc: 'Wybierz Gemini, Grok, Claude lub ChatGPT w Ustawieniach, aby asystent mógł dopisywać wpisy i odpowiadać na podstawie Twojego dziennika.',
    aiGoToSettings: 'Skonfiguruj AI w Ustawieniach',
    aiInputPlaceholder: 'Dopisz posiłek, lek lub zadaj pytanie…',
    aiClearChat: 'Wyczyść',
    aiSavedBadge: 'Zapisano w dzienniku',
    aiWelcomeMsg: 'Cześć! Napisz, co zjadłaś, wzięłaś albo jak się czujesz — dopiszę to chronologicznie do wybranego dnia i zapiszę na Dropboxie.',
    aiThinking: 'Myślę…',
    onboardingTitle: 'Witaj w swoim dzienniku',
    onboardingSubtitle: 'Nadaj temu miejscu własną nazwę. Dropboxa i AI możesz podłączyć w każdej chwili w Ustawieniach.',
    onboardingNameLabel: 'Nazwa Twojego dziennika',
    onboardingFolderLabel: 'Nazwa folderu na Dropboxie',
    onboardingStartBtn: 'Zacznij pisać',
    providers: {
      gemini: {
        name: 'Gemini',
        company: 'Google',
        keyUrl: 'https://aistudio.google.com/apikey',
      },
      grok: {
        name: 'Grok',
        company: 'xAI',
        keyUrl: 'https://console.x.ai/',
      },
      claude: {
        name: 'Claude',
        company: 'Anthropic',
        keyUrl: 'https://console.anthropic.com/settings/keys',
      },
      chatgpt: {
        name: 'ChatGPT',
        company: 'OpenAI',
        keyUrl: 'https://platform.openai.com/api-keys',
      },
    },
    weekdaysShort: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'],
  },
};

export function formatLongDate(isoDate: string, lang: Language): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const locale = lang === 'pl' ? 'pl-PL' : 'en-US';
  const formatted = dt.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatMonthYear(year: number, monthIndex: number, lang: Language): string {
  const dt = new Date(year, monthIndex, 1);
  const locale = lang === 'pl' ? 'pl-PL' : 'en-US';
  const formatted = dt.toLocaleDateString(locale, {
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}
