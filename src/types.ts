// 予定のデータの形。ブラウザの localStorage にこの形の配列を JSON で保存する。

/** 繰り返しの種類 */
export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

/** 色分けの種類（実際の色は colors.ts） */
export type ColorKey = 'coral' | 'peach' | 'butter' | 'sage' | 'sky' | 'lavender' | 'rose' | 'gray';

export interface CalendarEvent {
  id: string;
  title: string;
  color: ColorKey;
  /** 終日の予定なら true */
  allDay: boolean;
  /** 開始日 YYYY-MM-DD */
  startDate: string;
  /** 終了日 YYYY-MM-DD（終日の予定のみ複数日にできる。時刻ありの予定は startDate と同じ） */
  endDate: string;
  /** 開始時刻 HH:MM（終日なら空） */
  startTime: string;
  /** 終了時刻 HH:MM（終日なら空） */
  endTime: string;
  memo: string;
  location: string;
  repeat: Repeat;
  /** 繰り返しの終了日 YYYY-MM-DD（空ならずっと） */
  repeatUntil: string;
  /** 繰り返しのうち「この日だけ削除」した回の開始日 */
  exceptions: string[];
  createdAt: string;
  updatedAt: string;
}

/** 画面に出すための「ある日に起きる1回分」 */
export interface Occurrence {
  event: CalendarEvent;
  /** この回の開始日 */
  startDate: string;
  /** この回の終了日 */
  endDate: string;
}
