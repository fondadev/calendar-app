import { useEffect, useRef, useState } from 'react';
import type { CalendarEvent, Occurrence } from '../types';
import { COLORS } from '../colors';
import { WEEKDAYS, addDays, fromKey, startOfWeek, timeToMinutes } from '../dateUtils';
import { occurrencesInRange } from '../recurrence';

interface Props {
  cursor: string;
  today: string;
  events: CalendarEvent[];
  onPickDay: (day: string) => void;
  onPickEvent: (ev: CalendarEvent, occurrenceStart: string) => void;
  onPickSlot: (day: string, hour: number) => void;
}

/** 1時間の高さ（px）。styles.css の --hour-h と合わせる */
const HOUR_H = 48;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function WeekView({ cursor, today, events, onPickDay, onPickEvent, onPickSlot }: Props) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const occ = occurrencesInRange(events, days[0], days[6]);
  const allDay = occ.filter((o) => o.event.allDay);
  const timed = occ.filter((o) => !o.event.allDay);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // 最初は朝7時あたりを表示
    if (scrollRef.current) scrollRef.current.scrollTop = HOUR_H * 7 - 12;
  }, []);

  // 現在時刻の線（1分ごとに更新）
  const [nowMin, setNowMin] = useState(() => minutesNow());
  useEffect(() => {
    const t = window.setInterval(() => setNowMin(minutesNow()), 60000);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div className="week">
      <div className="week-head">
        <div className="gutter" />
        {days.map((d) => {
          const date = fromKey(d);
          return (
            <button
              key={d}
              className={`week-day wd-${date.getDay()}${d === today ? ' today' : ''}`}
              onClick={() => onPickDay(d)}
            >
              <span className="week-wd">{WEEKDAYS[date.getDay()]}</span>
              <span className="week-num">{date.getDate()}</span>
            </button>
          );
        })}
      </div>

      <div className="week-allday">
        <div className="gutter gutter-label">終日</div>
        {days.map((d) => {
          const list = allDay.filter((o) => d >= o.startDate && d <= o.endDate);
          return (
            <div key={d} className="allday-col" onClick={() => onPickDay(d)}>
              {list.map((o) => {
                const col = COLORS[o.event.color];
                return (
                  <button
                    key={o.event.id + o.startDate}
                    className="allday-chip"
                    style={{ background: col.bg, color: col.fg }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPickEvent(o.event, o.startDate);
                    }}
                  >
                    {o.event.title || '（無題）'}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="week-scroll" ref={scrollRef}>
        <div className="week-body" style={{ height: HOUR_H * 24 }}>
          <div className="gutter">
            {HOURS.map((h) => (
              <div key={h} className="hour-label" style={{ top: h * HOUR_H }}>
                {h === 0 ? '' : `${h}:00`}
              </div>
            ))}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className="day-col"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const hour = Math.min(23, Math.max(0, Math.floor((e.clientY - rect.top) / HOUR_H)));
                onPickSlot(d, hour);
              }}
            >
              {HOURS.map((h) => (
                <div key={h} className="hour-line" style={{ top: h * HOUR_H }} />
              ))}
              {layout(timed.filter((o) => o.startDate === d)).map(({ o, col, cols }) => {
                const c = COLORS[o.event.color];
                const top = (timeToMinutes(o.event.startTime) / 60) * HOUR_H;
                const h = Math.max(
                  18,
                  ((timeToMinutes(o.event.endTime) - timeToMinutes(o.event.startTime)) / 60) * HOUR_H - 2,
                );
                return (
                  <button
                    key={o.event.id + o.startDate}
                    className="timed"
                    style={{
                      top,
                      height: h,
                      left: `calc(${(col / cols) * 100}% + 1px)`,
                      width: `calc(${100 / cols}% - 2px)`,
                      background: c.bg,
                      color: c.fg,
                      borderLeftColor: c.dot,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPickEvent(o.event, o.startDate);
                    }}
                  >
                    <span className="timed-title">{o.event.title || '（無題）'}</span>
                    {h > 30 && <span className="timed-time">{o.event.startTime}</span>}
                  </button>
                );
              })}
              {d === today && (
                <div className="now-line" style={{ top: (nowMin / 60) * HOUR_H }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function minutesNow(): number {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

/** 重なる予定を横に並べるための列の割り当て */
function layout(list: Occurrence[]): { o: Occurrence; col: number; cols: number }[] {
  const items = list
    .map((o) => ({ o, s: timeToMinutes(o.event.startTime), e: timeToMinutes(o.event.endTime) }))
    .sort((a, b) => a.s - b.s || b.e - a.e);
  const out: { o: Occurrence; col: number; cols: number }[] = [];
  let group: { o: Occurrence; col: number; e: number }[] = [];
  let groupEnd = -1;
  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1));
    for (const g of group) out.push({ o: g.o, col: g.col, cols });
    group = [];
  };
  for (const it of items) {
    if (group.length && it.s >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    // 空いている一番左の列
    let col = 0;
    while (group.some((g) => g.col === col && g.e > it.s)) col++;
    group.push({ o: it.o, col, e: it.e });
    groupEnd = Math.max(groupEnd, it.e);
  }
  if (group.length) flush();
  return out;
}
