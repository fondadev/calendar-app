import { useEffect, useRef, useState } from 'react';
import type { CalendarEvent, ColorKey, Repeat } from '../types';
import { COLORS, COLOR_KEYS } from '../colors';
import { formatDayLong, timeToMinutes } from '../dateUtils';
import { REPEAT_LABELS } from '../recurrence';
import { newId } from '../storage';

export type FormTarget =
  | { mode: 'new'; day: string; hour?: number }
  | { mode: 'edit'; event: CalendarEvent; occurrenceStart: string };

interface Props {
  target: FormTarget;
  onCancel: () => void;
  onSave: (ev: CalendarEvent) => void;
  onDeleteAll: (id: string) => void;
  onDeleteOne: (id: string, occurrenceStart: string) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

function plusHour(t: string): string {
  const m = timeToMinutes(t) + 60;
  return m >= 24 * 60 ? '23:59' : `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

function initial(target: FormTarget) {
  if (target.mode === 'edit') {
    const e = target.event;
    return {
      title: e.title,
      color: e.color,
      allDay: e.allDay,
      startDate: e.startDate,
      endDate: e.endDate,
      startTime: e.startTime || '09:00',
      endTime: e.endTime || '10:00',
      location: e.location,
      memo: e.memo,
      repeat: e.repeat,
      repeatUntil: e.repeatUntil,
    };
  }
  const startTime = target.hour !== undefined ? `${pad(target.hour)}:00` : '09:00';
  return {
    title: '',
    color: 'coral' as ColorKey,
    allDay: false,
    startDate: target.day,
    endDate: target.day,
    startTime,
    endTime: plusHour(startTime),
    location: '',
    memo: '',
    repeat: 'none' as Repeat,
    repeatUntil: '',
  };
}

/** 予定の追加・変更画面 */
export function EventForm({ target, onCancel, onSave, onDeleteAll, onDeleteOne }: Props) {
  const [f, setF] = useState(() => initial(target));
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const editing = target.mode === 'edit' ? target.event : null;
  const confirmRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // 削除の確認を出したら、見える位置までスクロール
    if (confirmDelete) confirmRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [confirmDelete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  function set<K extends keyof typeof f>(key: K, value: (typeof f)[K]) {
    setF((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'startDate' && next.endDate < next.startDate) next.endDate = next.startDate;
      if (key === 'startTime' && next.endTime <= next.startTime) next.endTime = plusHour(next.startTime);
      return next;
    });
    setError('');
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.startDate) return setError('日付を入れてください');
    if (!f.allDay) {
      if (!f.startTime || !f.endTime) return setError('開始と終了の時刻を入れてください');
      if (f.endTime <= f.startTime) return setError('終了時刻は開始時刻より後にしてください');
    } else if (f.endDate < f.startDate) {
      return setError('終了日は開始日以降にしてください');
    }
    if (f.repeat !== 'none' && f.repeatUntil && f.repeatUntil < f.startDate) {
      return setError('繰り返しの終了日は開始日以降にしてください');
    }
    const now = new Date().toISOString();
    onSave({
      id: editing?.id ?? newId(),
      title: f.title.trim(),
      color: f.color,
      allDay: f.allDay,
      startDate: f.startDate,
      endDate: f.allDay ? f.endDate || f.startDate : f.startDate,
      startTime: f.allDay ? '' : f.startTime,
      endTime: f.allDay ? '' : f.endTime,
      location: f.location.trim(),
      memo: f.memo,
      repeat: f.repeat,
      repeatUntil: f.repeat === 'none' ? '' : f.repeatUntil,
      exceptions: editing?.exceptions ?? [],
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
  }

  const recurring = editing && editing.repeat !== 'none';

  return (
    <div className="overlay form-overlay" onClick={onCancel}>
      <form
        className="sheet form-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={editing ? '予定の変更' : '予定の追加'}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <header className="sheet-head form-head">
          <button type="button" className="text-btn" onClick={onCancel}>
            キャンセル
          </button>
          <h2>{editing ? '予定の変更' : '予定の追加'}</h2>
          <button type="submit" className="text-btn strong">
            保存
          </button>
        </header>

        <div className="form-body">
          {recurring && target.mode === 'edit' && (
            <p className="note">
              繰り返しの予定です。変更はすべての回に反映されます（押した回: {formatDayLong(target.occurrenceStart)}）。
            </p>
          )}

          <label className="field">
            <span className="field-label">タイトル</span>
            <input
              type="text"
              value={f.title}
              placeholder="予定の名前"
              autoFocus={!editing}
              onChange={(e) => set('title', e.target.value)}
            />
          </label>

          <div className="field">
            <span className="field-label">色</span>
            <div className="color-row" role="radiogroup" aria-label="色">
              {COLOR_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={f.color === k}
                  aria-label={COLORS[k].label}
                  className={`swatch${f.color === k ? ' on' : ''}`}
                  style={{ background: COLORS[k].dot }}
                  onClick={() => set('color', k)}
                />
              ))}
            </div>
          </div>

          <label className="field row">
            <span className="field-label">終日</span>
            <input
              type="checkbox"
              className="switch"
              checked={f.allDay}
              onChange={(e) => set('allDay', e.target.checked)}
            />
          </label>

          <div className="field two">
            <label>
              <span className="field-label">{f.allDay ? '開始日' : '日付'}</span>
              <input type="date" value={f.startDate} required onChange={(e) => set('startDate', e.target.value)} />
            </label>
            {f.allDay && (
              <label>
                <span className="field-label">終了日</span>
                <input
                  type="date"
                  value={f.endDate}
                  min={f.startDate}
                  onChange={(e) => set('endDate', e.target.value)}
                />
              </label>
            )}
          </div>

          {!f.allDay && (
            <div className="field two">
              <label>
                <span className="field-label">開始</span>
                <input type="time" value={f.startTime} onChange={(e) => set('startTime', e.target.value)} />
              </label>
              <label>
                <span className="field-label">終了</span>
                <input type="time" value={f.endTime} onChange={(e) => set('endTime', e.target.value)} />
              </label>
            </div>
          )}

          <div className="field two">
            <label>
              <span className="field-label">繰り返し</span>
              <select value={f.repeat} onChange={(e) => set('repeat', e.target.value as Repeat)}>
                {(Object.keys(REPEAT_LABELS) as Repeat[]).map((r) => (
                  <option key={r} value={r}>
                    {REPEAT_LABELS[r]}
                  </option>
                ))}
              </select>
            </label>
            {f.repeat !== 'none' && (
              <label>
                <span className="field-label">いつまで（空欄でずっと）</span>
                <input
                  type="date"
                  value={f.repeatUntil}
                  min={f.startDate}
                  onChange={(e) => set('repeatUntil', e.target.value)}
                />
              </label>
            )}
          </div>

          <label className="field">
            <span className="field-label">場所</span>
            <input type="text" value={f.location} placeholder="（任意）" onChange={(e) => set('location', e.target.value)} />
          </label>

          <label className="field">
            <span className="field-label">メモ</span>
            <textarea rows={3} value={f.memo} placeholder="（任意）" onChange={(e) => set('memo', e.target.value)} />
          </label>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="primary-btn wide">
            保存
          </button>

          {editing && !confirmDelete && (
            <button type="button" className="danger-btn wide" onClick={() => setConfirmDelete(true)}>
              この予定を削除
            </button>
          )}
          {editing && confirmDelete && (
            <div className="confirm" ref={confirmRef}>
              <p>{recurring ? 'どの回を削除しますか？' : 'この予定を削除しますか？'}</p>
              {recurring && target.mode === 'edit' && (
                <button
                  type="button"
                  className="danger-btn wide"
                  onClick={() => onDeleteOne(editing.id, target.occurrenceStart)}
                >
                  この回だけ削除（{formatDayLong(target.occurrenceStart)}）
                </button>
              )}
              <button type="button" className="danger-btn wide" onClick={() => onDeleteAll(editing.id)}>
                {recurring ? 'すべての回を削除' : '削除する'}
              </button>
              <button type="button" className="text-btn wide" onClick={() => setConfirmDelete(false)}>
                やめる
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
