import type { CalendarEvent } from './types';

// 予定はこのブラウザの localStorage にだけ保存する。外部には送らない。
const KEY = 'calendar-app/events/v1';

export function loadEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.map(normalize).filter((e): e is CalendarEvent => e !== null);
  } catch {
    return [];
  }
}

/** 保存に成功したら true */
export function saveEvents(events: CalendarEvent[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(events));
    return true;
  } catch {
    return false;
  }
}

// 古い形や壊れたデータが混ざっていても落ちないように、足りない項目を補う
function normalize(x: unknown): CalendarEvent | null {
  if (!x || typeof x !== 'object') return null;
  const e = x as Partial<CalendarEvent>;
  if (typeof e.id !== 'string' || typeof e.startDate !== 'string') return null;
  const now = new Date().toISOString();
  return {
    id: e.id,
    title: e.title ?? '',
    color: e.color ?? 'coral',
    allDay: e.allDay ?? true,
    startDate: e.startDate,
    endDate: e.endDate && e.endDate >= e.startDate ? e.endDate : e.startDate,
    startTime: e.startTime ?? '',
    endTime: e.endTime ?? '',
    memo: e.memo ?? '',
    location: e.location ?? '',
    repeat: e.repeat ?? 'none',
    repeatUntil: e.repeatUntil ?? '',
    exceptions: Array.isArray(e.exceptions) ? e.exceptions : [],
    createdAt: e.createdAt ?? now,
    updatedAt: e.updatedAt ?? now,
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
