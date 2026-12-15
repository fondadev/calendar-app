import type { ColorKey } from './types';

/** 色分けの一覧。bg は予定の帯、fg はその上の文字色 */
export const COLORS: Record<ColorKey, { label: string; bg: string; fg: string; dot: string }> = {
  coral: { label: 'コーラル', bg: '#f6d3c7', fg: '#7a3524', dot: '#e88a6c' },
  peach: { label: 'ピーチ', bg: '#fbe0c4', fg: '#7a4618', dot: '#f0a45f' },
  butter: { label: 'バター', bg: '#f8ecbc', fg: '#6b5a12', dot: '#e3c34d' },
  sage: { label: 'セージ', bg: '#d6e8df', fg: '#2f5a49', dot: '#78aa94' },
  sky: { label: 'スカイ', bg: '#d4e5f3', fg: '#274b6b', dot: '#6fa3cf' },
  lavender: { label: 'ラベンダー', bg: '#e2dcf2', fg: '#463a73', dot: '#9a8ad0' },
  rose: { label: 'ローズ', bg: '#f5d5e1', fg: '#74304b', dot: '#de87a8' },
  gray: { label: 'グレー', bg: '#e6e3df', fg: '#4a4744', dot: '#a29e98' },
};

export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];
