# カレンダー（calendar-app）

シンプルでやわらかい見た目の、個人用カレンダー Web アプリ。iPhone の Safari でホーム画面に追加して使うことを想定。

## 公開URL

https://fondadev.github.io/calendar-app/

## できること（段階1a）

- 月表示／週表示（時間軸）。日付を押すとその日の予定リスト
- 予定の追加・変更・削除（項目: タイトル、色、終日 or 開始・終了時刻、メモ、場所、繰り返し）
- 繰り返し: 毎日・毎週・毎月・毎年、終了日の指定、「この回だけ削除」
- 予定はブラウザの localStorage にだけ保存（サーバーや外部には送らない）

## 使った技術

- Vite + React + TypeScript
- 部品ライブラリ・日付ライブラリは使わず自作（依存を最小にし、見た目をオリジナルにするため）
- GitHub Pages（GitHub Actions で自動公開）

## 工夫したこと

- 繰り返し予定は1件だけ保存し、表示する期間の分だけ計算して展開（`src/recurrence.ts`）
- 毎月31日・2月29日のように該当日がない月は飛ばす
- 日付は `YYYY-MM-DD` の文字列で扱い、タイムゾーンによるずれを防ぐ
- iPhone 向け: 入力欄 16px 以上（入力時の拡大を防ぐ）、セーフエリア対応、ホーム画面用アイコンと manifest

## 手元で動かす

```sh
npm install
npm run dev       # 開発用サーバー
npm run build     # 型チェック + dist/ に書き出し
npm run preview   # dist/ を http://localhost:4173/calendar-app/ で確認
npm run icons     # public/ のアイコン PNG を作り直す
```

## 公開のしくみ

`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）が `npm ci` → `npm run build` を行い、`dist/` を GitHub Pages に公開する。
