export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, delta: number): string {
  const dt = parseIsoDate(iso);
  dt.setDate(dt.getDate() + delta);
  return toIsoDate(dt);
}

export function getCenteredWeek(centerIso: string): string[] {
  return [-3, -2, -1, 0, 1, 2, 3].map((offset) => addDays(centerIso, offset));
}

export function getMonthGrid(year: number, monthIndex: number): { iso: string; inMonth: boolean }[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Monday = 0 ... Sunday = 6
  const startDow = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startDow);
  const cells: { iso: string; inMonth: boolean }[] = [];

  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart);
    dt.setDate(gridStart.getDate() + i);
    cells.push({
      iso: toIsoDate(dt),
      inMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function currentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function addMinutesFromNow(minutes: number): string {
  const dt = new Date(Date.now() + minutes * 60_000);
  return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

export function shortDayLabel(iso: string, lang: 'en' | 'pl'): string {
  const dt = parseIsoDate(iso);
  const locale = lang === 'pl' ? 'pl-PL' : 'en-US';
  return dt.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').slice(0, 3);
}
