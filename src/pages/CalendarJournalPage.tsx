import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CopyPlus,
  Download,
  Edit3,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { formatMonthYear, Translations } from '../i18n';
import {
  DayRecord,
  EntryCategory,
  JournalEntry,
  Language,
  ReminderItem,
  TreatmentBadge,
} from '../types';
import {
  addDays,
  addMinutesFromNow,
  currentTimeHHMM,
  getCenteredWeek,
  getMonthGrid,
  parseIsoDate,
  shortDayLabel,
  todayIso,
} from '../utils/dates';
import {
  downloadReminderIcs,
  getNotificationPermission,
  playGentleChime,
  requestNotificationPermission,
} from '../utils/reminders';

interface CalendarJournalPageProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  days: Record<string, DayRecord>;
  currentDay: DayRecord;
  onUpdateDay: (day: DayRecord) => void;
  reminders: ReminderItem[];
  onAddReminder: (reminder: Omit<ReminderItem, 'id'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  journalName: string;
  language: Language;
  t: Translations;
}

const CATEGORY_TONE: Record<EntryCategory, string> = {
  meal: 'peach',
  medication: 'sage',
  symptom: 'lavender',
  note: 'honey',
};

const TONES: TreatmentBadge['tone'][] = ['sage', 'honey', 'peach', 'lavender'];

export const CalendarJournalPage: React.FC<CalendarJournalPageProps> = ({
  selectedDate,
  onSelectDate,
  days,
  currentDay,
  onUpdateDay,
  reminders,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  journalName,
  language,
  t,
}) => {
  const [monthOpen, setMonthOpen] = useState(false);
  const selectedDt = parseIsoDate(selectedDate);
  const [viewYear, setViewYear] = useState(selectedDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDt.getMonth());

  // Quick-add entry state
  const [entryTime, setEntryTime] = useState(currentTimeHHMM());
  const [entryCategory, setEntryCategory] = useState<EntryCategory>('meal');
  const [entryText, setEntryText] = useState('');

  // Inline entry edit state
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editCategory, setEditCategory] = useState<EntryCategory>('note');
  const [editText, setEditText] = useState('');

  // Treatment badge form
  const [showBadgeForm, setShowBadgeForm] = useState(false);
  const [badgeLabel, setBadgeLabel] = useState('');
  const [badgeDay, setBadgeDay] = useState('1');
  const [badgeTone, setBadgeTone] = useState<TreatmentBadge['tone']>('sage');

  // Reminder form
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState(addMinutesFromNow(120));
  const [reminderRepeat, setReminderRepeat] = useState(false);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());

  const today = todayIso();
  const weekDates = useMemo(() => getCenteredWeek(selectedDate), [selectedDate]);
  const monthCells = useMemo(() => getMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const prevDate = addDays(selectedDate, -1);
  const prevDayBadges = days[prevDate]?.badges || [];

  const hasContent = (iso: string) => {
    const rec = days[iso];
    return Boolean(rec && (rec.entries.length > 0 || rec.summary.trim() || rec.badges.length > 0));
  };

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = entryText.trim();
    if (!cleaned) return;

    const newEntry: JournalEntry = {
      id: crypto.randomUUID(),
      time: entryTime || currentTimeHHMM(),
      category: entryCategory,
      text: cleaned,
    };

    const nextEntries = [...currentDay.entries, newEntry].sort((a, b) =>
      a.time.localeCompare(b.time)
    );
    onUpdateDay({
      ...currentDay,
      entries: nextEntries,
      updatedAt: new Date().toISOString(),
    });
    setEntryText('');
    setEntryTime(currentTimeHHMM());
  };

  const startEditEntry = (entry: JournalEntry) => {
    setEditingEntryId(entry.id);
    setEditTime(entry.time);
    setEditCategory(entry.category);
    setEditText(entry.text);
  };

  const saveEditEntry = () => {
    if (!editingEntryId || !editText.trim()) return;
    const nextEntries = currentDay.entries
      .map((item) =>
        item.id === editingEntryId
          ? { ...item, time: editTime || item.time, category: editCategory, text: editText.trim() }
          : item
      )
      .sort((a, b) => a.time.localeCompare(b.time));
    onUpdateDay({
      ...currentDay,
      entries: nextEntries,
      updatedAt: new Date().toISOString(),
    });
    setEditingEntryId(null);
  };

  const deleteEntry = (id: string) => {
    onUpdateDay({
      ...currentDay,
      entries: currentDay.entries.filter((e) => e.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddBadge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!badgeLabel.trim()) return;
    const nextBadge: TreatmentBadge = {
      id: crypto.randomUUID(),
      label: badgeLabel.trim(),
      day: Math.max(1, Number(badgeDay) || 1),
      tone: badgeTone,
    };
    onUpdateDay({
      ...currentDay,
      badges: [...currentDay.badges, nextBadge],
      updatedAt: new Date().toISOString(),
    });
    setBadgeLabel('');
    setBadgeDay('1');
    setShowBadgeForm(false);
  };

  const handleCopyPrevBadges = () => {
    if (prevDayBadges.length === 0) return;
    const copied: TreatmentBadge[] = prevDayBadges.map((b) => ({
      ...b,
      id: crypto.randomUUID(),
      day: b.day + 1,
    }));
    onUpdateDay({
      ...currentDay,
      badges: copied,
      updatedAt: new Date().toISOString(),
    });
  };

  const removeBadge = (id: string) => {
    onUpdateDay({
      ...currentDay,
      badges: currentDay.badges.filter((b) => b.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSummaryChange = (summary: string) => {
    onUpdateDay({
      ...currentDay,
      summary,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderTitle.trim() || !reminderTime) return;
    onAddReminder({
      title: reminderTitle.trim(),
      time: reminderTime,
      repeatDaily: reminderRepeat,
      enabled: true,
      sound: true,
    });
    setReminderTitle('');
  };

  const handleEnableNotif = async () => {
    const result = await requestNotificationPermission();
    setNotifPerm(result);
  };

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  return (
    <>
      {/* 1. Date Navigation Card */}
      <section className="card">
        <div className="date-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSelectDate(addDays(selectedDate, -1))}
              aria-label="Previous day"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                onSelectDate(today);
                const now = parseIsoDate(today);
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
              }}
            >
              {t.todayBtn}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSelectDate(addDays(selectedDate, 1))}
              aria-label="Next day"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const dt = parseIsoDate(selectedDate);
              setViewYear(dt.getFullYear());
              setViewMonth(dt.getMonth());
              setMonthOpen((v) => !v);
            }}
          >
            <CalendarIcon size={14} />
            <span>{monthOpen ? t.hideMonthCalendar : t.showMonthCalendar}</span>
          </button>
        </div>

        {/* 7-day strip */}
        <div className="date-strip">
          {weekDates.map((iso) => {
            const dom = Number(iso.split('-')[2]);
            const isActive = iso === selectedDate;
            const isToday = iso === today;
            return (
              <button
                key={iso}
                type="button"
                className={`day-pill ${isActive ? 'active' : ''} ${isToday ? 'today' : ''}`}
                onClick={() => onSelectDate(iso)}
              >
                <span className="dow">{shortDayLabel(iso, language)}</span>
                <span className="dom">{dom}</span>
                {hasContent(iso) && <span className="day-dot" />}
              </button>
            );
          })}
        </div>

        {/* Expandable full monthly calendar */}
        {monthOpen && (
          <div style={{ paddingTop: 8, borderTop: '1px solid var(--border-soft)' }}>
            <div className="month-grid-header">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <strong style={{ fontSize: '0.94rem' }}>
                {formatMonthYear(viewYear, viewMonth, language)}
              </strong>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="month-weekdays">
              {t.weekdaysShort.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="month-cells">
              {monthCells.map((cell) => (
                <button
                  key={cell.iso}
                  type="button"
                  className={`month-cell ${!cell.inMonth ? 'outside' : ''} ${
                    cell.iso === selectedDate ? 'active' : ''
                  }`}
                  onClick={() => {
                    onSelectDate(cell.iso);
                    setMonthOpen(false);
                  }}
                >
                  <span>{Number(cell.iso.split('-')[2])}</span>
                  {hasContent(cell.iso) && (
                    <span
                      className="day-dot"
                      style={{
                        background:
                          cell.iso === selectedDate ? 'var(--pastel-honey-bg)' : 'var(--accent)',
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Daily Trackers / Treatment Courses */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t.treatmentsTitle}</h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {currentDay.badges.length === 0 && prevDayBadges.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopyPrevBadges}
              >
                <CopyPlus size={14} />
                <span>{t.copyPrevTreatments}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowBadgeForm((v) => !v)}
            >
              <Plus size={14} />
              <span>{t.addTreatment}</span>
            </button>
          </div>
        </div>

        {currentDay.badges.length > 0 && (
          <div className="badges-wrap">
            {currentDay.badges.map((badge) => (
              <span key={badge.id} className={`badge-chip ${badge.tone}`}>
                <span>
                  {badge.label} • {t.dayShort} {badge.day}
                </span>
                <button
                  type="button"
                  className="badge-remove"
                  aria-label={t.deleteBtn}
                  onClick={() => removeBadge(badge.id)}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}

        {showBadgeForm && (
          <form className="quick-add-form" onSubmit={handleAddBadge}>
            <input
              className="input-soft text-input"
              type="text"
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder={t.treatmentPlaceholder}
            />
            <input
              className="input-soft"
              style={{ width: 82 }}
              type="number"
              min={1}
              value={badgeDay}
              onChange={(e) => setBadgeDay(e.target.value)}
              aria-label={t.dayShort}
            />
            <select
              className="select-soft"
              value={badgeTone}
              onChange={(e) => setBadgeTone(e.target.value as TreatmentBadge['tone'])}
            >
              {TONES.map((tone) => (
                <option key={tone} value={tone}>
                  {tone}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary btn-sm">
              {t.addBtn}
            </button>
          </form>
        )}
      </section>

      {/* 3. Morning & Daily Summary */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{t.dailySummaryTitle}</h2>
        </div>
        <textarea
          className="textarea-soft"
          value={currentDay.summary}
          onChange={(e) => handleSummaryChange(e.target.value)}
          placeholder={t.dailySummaryPlaceholder}
        />
      </section>

      {/* 4. Day Entries Timeline + Quick Add */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Clock size={16} />
            <span>{t.entriesTitle}</span>
          </h2>
          <span className="pill neutral">{currentDay.entries.length}</span>
        </div>

        {currentDay.entries.length === 0 ? (
          <p className="muted-text">{t.noEntriesYet}</p>
        ) : (
          <div className="entry-list">
            {currentDay.entries.map((entry) =>
              editingEntryId === entry.id ? (
                <div key={entry.id} className="entry-row" style={{ flexWrap: 'wrap' }}>
                  <input
                    type="time"
                    className="input-soft"
                    style={{ width: 108 }}
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                  />
                  <select
                    className="select-soft"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as EntryCategory)}
                  >
                    {(Object.keys(t.categories) as EntryCategory[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {t.categories[cat]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="input-soft"
                    style={{ flex: 1, minWidth: 160 }}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                  />
                  <button type="button" className="btn btn-primary btn-sm" onClick={saveEditEntry}>
                    <Check size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingEntryId(null)}
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div key={entry.id} className="entry-row">
                  <span className="entry-time">{entry.time}</span>
                  <div className="entry-main">
                    <div>
                      <span className={`pill ${CATEGORY_TONE[entry.category]}`} style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                        {t.categories[entry.category]}
                      </span>
                    </div>
                    <div className="entry-text">{entry.text}</div>
                  </div>
                  <div className="entry-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      title={t.editBtn}
                      onClick={() => startEditEntry(entry)}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title={t.deleteBtn}
                      onClick={() => deleteEntry(entry.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        <form className="quick-add-form" onSubmit={handleAddEntry} style={{ paddingTop: 4 }}>
          <input
            type="time"
            className="input-soft time-input"
            value={entryTime}
            onChange={(e) => setEntryTime(e.target.value)}
            aria-label="Time"
          />
          <select
            className="select-soft cat-select"
            value={entryCategory}
            onChange={(e) => setEntryCategory(e.target.value as EntryCategory)}
            aria-label="Category"
          >
            {(Object.keys(t.categories) as EntryCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {t.categories[cat]}
              </option>
            ))}
          </select>
          <input
            type="text"
            className="input-soft text-input"
            value={entryText}
            onChange={(e) => setEntryText(e.target.value)}
            placeholder={t.quickAddPlaceholder}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={15} />
            <span>{t.addBtn}</span>
          </button>
        </form>
      </section>

      {/* 5. Reminders with Browser Sound Chime & Phone .ics Export */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Bell size={16} />
            <span>{t.remindersTitle}</span>
          </h2>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => playGentleChime()}
            >
              <Volume2 size={14} />
              <span>{t.testSound}</span>
            </button>
            {notifPerm === 'default' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleEnableNotif}
              >
                <Bell size={14} />
                <span>{t.enableNotifications}</span>
              </button>
            )}
            {notifPerm === 'granted' && (
              <span className="pill sage">{t.notificationsAllowed}</span>
            )}
            {notifPerm === 'denied' && (
              <span className="pill rose">{t.notificationsBlocked}</span>
            )}
          </div>
        </div>

        <form className="quick-add-form" onSubmit={handleCreateReminder}>
          <input
            type="time"
            className="input-soft time-input"
            value={reminderTime}
            onChange={(e) => setReminderTime(e.target.value)}
          />
          <input
            type="text"
            className="input-soft text-input"
            value={reminderTitle}
            onChange={(e) => setReminderTitle(e.target.value)}
            placeholder={t.reminderPlaceholder}
          />
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              padding: '0 4px',
            }}
          >
            <input
              type="checkbox"
              checked={reminderRepeat}
              onChange={(e) => setReminderRepeat(e.target.checked)}
            />
            <span>{t.dailyRepeat}</span>
          </label>
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} />
            <span>{t.addReminder}</span>
          </button>
        </form>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setReminderTime(addMinutesFromNow(90))}
          >
            {t.quickTimer90m}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setReminderTime(addMinutesFromNow(120))}
          >
            {t.quickTimer2h}
          </button>
        </div>

        {reminders.length === 0 ? (
          <p className="muted-text">{t.noRemindersYet}</p>
        ) : (
          <div className="reminder-list">
            {reminders.map((rem) => (
              <div key={rem.id} className="reminder-item" style={{ opacity: rem.enabled ? 1 : 0.55 }}>
                <div className="reminder-left">
                  <input
                    type="checkbox"
                    checked={rem.enabled}
                    onChange={() => onToggleReminder(rem.id)}
                  />
                  <span className="entry-time">{rem.time}</span>
                  <strong style={{ fontSize: '0.88rem' }}>{rem.title}</strong>
                  <span className="pill honey" style={{ fontSize: '0.7rem' }}>
                    {rem.repeatDaily ? t.dailyRepeat : t.onceToday}
                  </span>
                </div>
                <div className="reminder-right">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadReminderIcs(rem, journalName)}
                    title={t.exportIcs}
                  >
                    <Download size={13} />
                    <span>{t.exportIcs}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onDeleteReminder(rem.id)}
                    aria-label={t.deleteBtn}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};
