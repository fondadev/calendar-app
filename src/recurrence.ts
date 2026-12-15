import type { CalendarEvent, Occurrence } from './types';
import { addDays, daysInMonth, diffDays, fromKey, toKey } from './dateUtils';

/**
 * from〜to（両端を含む）の期間に表示される予定の回をすべて返す。
 * 繰り返しの予定は、この期間に重なる回だけを作る。
 * 毎月・毎年で該当日がない月（31日、2/29 など）はその月を飛ばす。
 */
export function occurrencesInRange(events: CalendarEvent[], from: string, to: string): Occurrence[] {
  const result: Occurrence[] = [];
  for (const ev of events) {
    const span = Math.max(0, diffDays(ev.startDate, ev.endDate));
    for (const start of startsInRange(ev, addDays(from, -span), to)) {
      if (ev.exceptions.includes(start)) continue;
      result.push({ event: ev, startDate: start, endDate: addDays(start, span) });
    }
  }
  return result.sort(compareOccurrences);
}

/** 1日ぶん */
export function occurrencesOnDay(events: CalendarEvent[], day: string): Occurrence[] {
  return occurrencesInRange(events, day, day);
}

function compareOccurrences(a: Occurrence, b: Occurrence): number {
  // 終日 → 時刻順 → タイトル順
  if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
  if (a.startDate !== b.startDate) return a.startDate < b.startDate ? -1 : 1;
  if (a.event.startTime !== b.event.startTime) return a.event.startTime < b.event.startTime ? -1 : 1;
  return a.event.title.localeCompare(b.event.title, 'ja');
}

/** 開始日が from〜to にある回の開始日の一覧 */
function startsInRange(ev: CalendarEvent, from: string, to: string): string[] {
  const base = ev.startDate;
  const until = ev.repeat !== 'none' && ev.repeatUntil && ev.repeatUntil < to ? ev.repeatUntil : to;
  const lo = base > from ? base : from;
  if (lo > until) return [];
  const out: string[] = [];

  switch (ev.repeat) {
    case 'none':
      if (base >= from && base <= to) out.push(base);
      break;
    case 'daily': {
      for (let d = lo; d <= until; d = addDays(d, 1)) out.push(d);
      break;
    }
    case 'weekly': {
      // base から7日おき。lo 以上の最初の回に合わせる
      const k = Math.ceil(diffDays(base, lo) / 7);
      for (let d = addDays(base, k * 7); d <= until; d = addDays(d, 7)) out.push(d);
      break;
    }
    case 'monthly': {
      const b = fromKey(base);
      const day = b.getDate();
      const l = fromKey(lo);
      let y = l.getFullYear();
      let m = l.getMonth();
      for (;;) {
        const first = toKey(new Date(y, m, 1));
        if (first > until) break;
        if (day <= daysInMonth(y, m)) {
          const d = toKey(new Date(y, m, day));
          if (d >= lo && d <= until) out.push(d);
        }
        m++;
        if (m > 11) {
          m = 0;
          y++;
        }
      }
      break;
    }
    case 'yearly': {
      const b = fromKey(base);
      const month = b.getMonth();
      const day = b.getDate();
      for (let y = fromKey(lo).getFullYear(); y <= fromKey(until).getFullYear(); y++) {
        if (day > daysInMonth(y, month)) continue;
        const d = toKey(new Date(y, month, day));
        if (d >= lo && d <= until) out.push(d);
      }
      break;
    }
  }
  return out;
}

export const REPEAT_LABELS: Record<CalendarEvent['repeat'], string> = {
  none: 'しない',
  daily: '毎日',
  weekly: '毎週',
  monthly: '毎月',
  yearly: '毎年',
};
