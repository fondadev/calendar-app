# 作品名

<!-- 1〜2行で、何を作ったか -->

## 公開URL

https://fondadev.github.io/<リポ名>/

## 使った技術

-

## 工夫したこと

-

## 公開のしくみ

`main` に push すると GitHub Actions（`.github/workflows/deploy.yml`）が動き、GitHub Pages に公開される。

- `package.json` がある場合: `npm ci` → `npm run build` → `dist/` を公開
- ない場合: `public/` をそのまま公開（`public/index.html` がトップページ）

初回だけ、リポの Settings > Pages > Source を「GitHub Actions」にする。
