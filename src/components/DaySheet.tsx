import { useEffect } from 'react';
import type { CalendarEvent } from '../types';
import { COLORS } from '../colors';
import { formatDayLong, formatDayShort } from '../dateUtils';
import { REPEAT_LABELS, occurrencesOnDay } from '../recurrence';

interface Props {
  day: string;
  events: CalendarEvent[];
  onClose: () => void;
  onAdd: () => void;
  onPick: (ev: CalendarEvent, occurrenceStart: string) => void;
}

/** 日付を押したときに下から出る、その日の予定リスト */
export function DaySheet({ day, events, onClose, onAdd, onPick }: Props) {
  const list = occurrencesOnDay(events, day);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`${formatDayLong(day)}の予定`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-grip" />
        <header className="sheet-head">
          <h2>{formatDayLong(day)}</h2>
          <button className="text-btn" onClick={onClose}>
            閉じる
          </button>
        </header>
        {list.length === 0 ? (
          <p className="empty">予定はありません</p>
        ) : (
          <ul className="day-list">
            {list.map((o) => {
              const ev = o.event;
              const col = COLORS[ev.color];
              const multi = o.startDate !== o.endDate;
              return (
                <li key={ev.id + o.startDate}>
                  <button className="day-item" onClick={() => onPick(ev, o.startDate)}>
                    <span className="day-bar" style={{ background: col.dot }} />
                    <span className="day-time">
                      {ev.allDay ? (
                        multi ? (
                          <>
                            終日
                            <small>
                              {formatDayShort(o.startDate)}〜{formatDayShort(o.endDate)}
                            </small>
                          </>
                        ) : (
                          '終日'
                        )
                      ) : (
                        <>
                          {ev.startTime}
                          <small>{ev.endTime}</small>
                        </>
                      )}
                    </span>
                    <span className="day-body">
                      <span className="day-title">{ev.title || '（無題）'}</span>
                      {ev.location && <span className="day-sub">場所: {ev.location}</span>}
                      {ev.repeat !== 'none' && <span className="day-sub">繰り返し: {REPEAT_LABELS[ev.repeat]}</span>}
                      {ev.memo && <span className="day-memo">{ev.memo}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button className="primary-btn wide" onClick={onAdd}>
          ＋ この日に予定を追加
        </button>
      </section>
    </div>
  );
}
