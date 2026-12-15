import type { CalendarEvent } from '../types';
import { COLORS } from '../colors';
import { WEEKDAYS, fromKey, monthGrid } from '../dateUtils';
import { occurrencesInRange } from '../recurrence';

interface Props {
  cursor: string;
  today: string;
  events: CalendarEvent[];
  onPickDay: (day: string) => void;
}

const MAX_CHIPS = 3;

export function MonthView({ cursor, today, events, onPickDay }: Props) {
  const c = fromKey(cursor);
  const month = c.getMonth();
  const days = monthGrid(c.getFullYear(), month);
  const occ = occurrencesInRange(events, days[0], days[days.length - 1]);

  // 日ごとに振り分け（複数日の終日予定は各日に出す）
  const byDay = new Map<string, typeof occ>();
  for (const o of occ) {
    for (const d of days) {
      if (d >= o.startDate && d <= o.endDate) {
        const list = byDay.get(d) ?? [];
        list.push(o);
        byDay.set(d, list);
      }
    }
  }

  return (
    <div className="month">
      <div className="month-head">
        {WEEKDAYS.map((w, i) => (
          <div key={w} className={`wd wd-${i}`}>
            {w}
          </div>
        ))}
      </div>
      <div className="month-grid">
        {days.map((d) => {
          const date = fromKey(d);
          const list = byDay.get(d) ?? [];
          const other = date.getMonth() !== month;
          return (
            <button
              key={d}
              className={`cell${other ? ' other' : ''}${d === today ? ' today' : ''} wd-${date.getDay()}`}
              onClick={() => onPickDay(d)}
              aria-label={`${date.getMonth() + 1}月${date.getDate()}日 予定${list.length}件`}
            >
              <span className="cell-num">{date.getDate()}</span>
              <span className="chips">
                {list.slice(0, MAX_CHIPS).map((o) => {
                  const col = COLORS[o.event.color];
                  return (
                    <span
                      key={o.event.id + o.startDate}
                      className="chip"
                      style={{ background: col.bg, color: col.fg }}
                    >
                      {o.event.title || '（無題）'}
                    </span>
                  );
                })}
                {list.length > MAX_CHIPS && <span className="more">+{list.length - MAX_CHIPS}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
