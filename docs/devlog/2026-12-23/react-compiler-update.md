# React Compiler の部品を上げる（上流の対応を待ってから）

- 日付: 2026-12-23
- PR: #106
- スレッド: Dependabot の更新 PR をマージする

## ひとことで

`oxc-transform-react` を 0.156.0 から 0.164.0 に上げました。Dependabot の PR（#57）は CI が通っていましたが、上流の `@vitejs/plugin-react` が対応していない版だったので 1 週間待ち、対応版（6.4.0）と一緒に上げました。

## やったこと

- 12-16 11:30 ごろ: Dependabot の PR #57（`oxc-transform-react` 0.156.0 → 0.158.0、開発用）を確認しました。CI はすべて通っていました。
- 同じ日: `vite.config.ts` の `react: { compiler: true }` で、この部品が本番の React Compiler として動くことを確かめました。`@vitejs/plugin-react` 6.3.1 は peerDependencies で `oxc-transform-react` を `>=0.152.0 <0.157.0` と決めていて、0.158.0 は範囲の外でした。上流では範囲を広げる PR（vitejs/vite-plugin-react#1639）がまだマージされていませんでした。
- 同じ日: Koki さんが「保留する」を選びました。#57 はその後、Dependabot がまとめの PR（#104）に置き換えて閉じました。#104 も plugin-react 6.3.1 のままで、`oxc-transform-react` だけが対応外の 0.163.0 になっていました。
- 12-23: `@vitejs/plugin-react` 6.4.0（12-22 公開）で範囲が `>=0.152.0 <0.165.0` に広がりました。`package.json` の範囲を同じにし、lockfile で plugin-react を 6.4.0、`oxc-transform-react` を最新の 0.164.0 にしました。
- 12-23: `npm run typecheck` と `npm run build` が通ることを確かめました。`npm run dev` で、React Compiler を通った部品（テーマの切り替え）が動くことも確かめました。

## 判断と理由

- CI が通っても、すぐには入れませんでした。React Compiler の出力は CI のビルドと型検査では確かめきれず、上流が対応すると言っていない版で本番のコードを変えたくなかったからです。
- 待つ間は PR を閉じずに残す、と Koki さんが決めました。
- `package.json` の範囲は、plugin-react の peerDependencies と同じにしました。こうしておくと、Dependabot が対応外の版を出しても npm が気づけます。
- 最新の 0.164.0 は新しい範囲に入るので、0.158 ではなく 0.164 まで上げました。

## つまずき

- npm は、範囲外の optional peer を見つけても止まりませんでした。代わりに plugin-react を `@void/react` の下に入れ子にしていました（`node_modules/@void/react/node_modules/@vitejs/plugin-react`）。lockfile をよく見ないと気づけません。
- plugin-react は `@void/react` を通した間接の依存なので、Dependabot はこれを上げません。手で `npm update @vitejs/plugin-react` をしました。
- lockfile の先頭（ルートの項目）の名前と engines が、package.json に合わせて書き換わりました。依存の版の変更ではありません。

## ブログに使えそうな話

- 「CI が緑でも入れない依存更新」: optional peer の範囲を見ないと、本番のビルドに使う部品が対応外になる話。
- Dependabot を任せきりにせず、上流の対応を待つ判断を残すやり方。

## 関連

- Dependabot PR #57、#104（#57 を置き換えたまとめの PR）
- vitejs/vite-plugin-react#1639（peer の範囲を広げる PR）
