import { useEffect, useState } from 'react';
import type { CalendarEvent } from './types';
import { loadEvents, saveEvents } from './storage';
import { addDays, formatMonth, fromKey, startOfWeek, todayKey } from './dateUtils';
import { MonthView } from './components/MonthView';
import { WeekView } from './components/WeekView';
import { DaySheet } from './components/DaySheet';
import { EventForm, type FormTarget } from './components/EventForm';

type ViewMode = 'month' | 'week';
const VIEW_KEY = 'calendar-app/view/v1';

export default function App() {
  const [events, setEvents] = useState<CalendarEvent[]>(() => loadEvents());
  const [saveError, setSaveError] = useState(false);
  const [view, setView] = useState<ViewMode>(() =>
    localStorage.getItem(VIEW_KEY) === 'week' ? 'week' : 'month',
  );
  // 表示の基準日（月表示ならその月、週表示ならその週）
  const [cursor, setCursor] = useState<string>(() => todayKey());
  // 予定リストを開いている日
  const [openDay, setOpenDay] = useState<string | null>(null);
  // 入力画面
  const [form, setForm] = useState<FormTarget | null>(null);

  useEffect(() => {
    setSaveError(!saveEvents(events));
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* 保存できなくても動作は続ける */
    }
  }, [view]);

  const cur = fromKey(cursor);
  const titleBase = view === 'month' ? cur : fromKey(startOfWeek(cursor));
  const title = formatMonth(titleBase.getFullYear(), titleBase.getMonth());

  function move(dir: -1 | 1) {
    if (view === 'month') {
      const d = new Date(cur.getFullYear(), cur.getMonth() + dir, 1);
      setCursor(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
      );
    } else {
      setCursor(addDays(cursor, dir * 7));
    }
  }

  function upsert(ev: CalendarEvent) {
    setEvents((list) => {
      const i = list.findIndex((e) => e.id === ev.id);
      if (i < 0) return [...list, ev];
      const next = list.slice();
      next[i] = ev;
      return next;
    });
  }

  function removeAll(id: string) {
    setEvents((list) => list.filter((e) => e.id !== id));
  }

  function removeOne(id: string, occurrenceStart: string) {
    setEvents((list) =>
      list.map((e) =>
        e.id === id
          ? { ...e, exceptions: [...e.exceptions, occurrenceStart], updatedAt: new Date().toISOString() }
          : e,
      ),
    );
  }

  const today = todayKey();

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-row">
          <button className="icon-btn" aria-label="前へ" onClick={() => move(-1)}>
            ‹
          </button>
          <h1 className="topbar-title">{title}</h1>
          <button className="icon-btn" aria-label="次へ" onClick={() => move(1)}>
            ›
          </button>
          <button className="today-btn" onClick={() => setCursor(today)}>
            今日
          </button>
        </div>
        <div className="segmented" role="tablist" aria-label="表示の切り替え">
          <button role="tab" aria-selected={view === 'month'} onClick={() => setView('month')}>
            月
          </button>
          <button role="tab" aria-selected={view === 'week'} onClick={() => setView('week')}>
            週
          </button>
        </div>
      </header>

      {saveError && (
        <div className="banner" role="alert">
          予定を保存できませんでした。プライベートブラウズや容量不足の可能性があります。
        </div>
      )}

      <main className="main">
        {view === 'month' ? (
          <MonthView cursor={cursor} today={today} events={events} onPickDay={setOpenDay} />
        ) : (
          <WeekView
            cursor={cursor}
            today={today}
            events={events}
            onPickDay={setOpenDay}
            onPickEvent={(ev, start) => setForm({ mode: 'edit', event: ev, occurrenceStart: start })}
            onPickSlot={(day, hour) => setForm({ mode: 'new', day, hour })}
          />
        )}
      </main>

      <button
        className="fab"
        aria-label="予定を追加"
        onClick={() => setForm({ mode: 'new', day: openDay ?? (cursorInView(view, cursor, today) ? today : cursor) })}
      >
        +
      </button>

      {openDay && (
        <DaySheet
          day={openDay}
          events={events}
          onClose={() => setOpenDay(null)}
          onAdd={() => setForm({ mode: 'new', day: openDay })}
          onPick={(ev, start) => setForm({ mode: 'edit', event: ev, occurrenceStart: start })}
        />
      )}

      {form && (
        <EventForm
          target={form}
          onCancel={() => setForm(null)}
          onSave={(ev) => {
            upsert(ev);
            setForm(null);
          }}
          onDeleteAll={(id) => {
            removeAll(id);
            setForm(null);
          }}
          onDeleteOne={(id, start) => {
            removeOne(id, start);
            setForm(null);
          }}
        />
      )}
    </div>
  );
}

/** 今日が表示中の月・週に入っているか */
function cursorInView(view: ViewMode, cursor: string, today: string): boolean {
  if (view === 'week') return startOfWeek(cursor) === startOfWeek(today);
  return cursor.slice(0, 7) === today.slice(0, 7);
}
