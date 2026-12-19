import { ReminderItem } from '../types';

/**
 * Plays a warm, gentle two-note pastel chime using Web Audio API
 * (no external mp3 files needed — works offline & on mobile browsers).
 */
export function playGentleChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 523.25, start: 0, dur: 0.45 }, // C5
      { freq: 659.25, start: 0.18, dur: 0.55 }, // E5
      { freq: 783.99, start: 0.36, dur: 0.7 }, // G5
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gain.gain.setValueAtTime(0.001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.14, now + n.start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + n.start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore autoplay restrictions silently
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.requestPermission();
}

export function sendBrowserNotification(title: string, body: string): void {
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: './favicon.svg',
      });
    } catch {
      // Fallback handled by in-app toast
    }
  }
}

/**
 * Generates and downloads a standard .ics calendar event with a 0-minute audio alarm
 * so iPhone / Android phones alert natively even when the browser is closed.
 */
export function downloadReminderIcs(reminder: ReminderItem, journalName: string): void {
  const [hours, minutes] = reminder.time.split(':').map(Number);
  const start = new Date();
  start.setHours(hours || 9, minutes || 0, 0, 0);
  if (start.getTime() < Date.now() - 60_000) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + 15 * 60_000);

  const fmt = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Calm Journal//EN',
    'BEGIN:VEVENT',
    `UID:${reminder.id}@calm-journal`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    ...(reminder.repeatDaily ? ['RRULE:FREQ=DAILY'] : []),
    `SUMMARY:${reminder.title}`,
    `DESCRIPTION:${journalName}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${reminder.title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${reminder.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 32) || 'reminder'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
