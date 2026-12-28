# hono のセキュリティ修正などを入れる（Dependabot の代わりに）

- 日付: 2026-12-23
- PR: #108
- スレッド: Dependabot の更新 PR をマージする

## ひとことで

hono を 4.13.28 に上げ、ルーターまわりのセキュリティ修正を入れました。あわせて vite・typescript・@types/react も上げました。void と @void/react（1.14.0 で固定）は変更が大きいので、別の PR にします。

## やったこと

- 11:38 ごろ: React Compiler の部品を上げる PR #106 をマージしました。直後に、Dependabot のまとめ PR #104（7 つの更新）が「別の方法で更新できる」として自動で閉じられました。
- #104 には hono 4.13.27 のセキュリティ修正が入っていたので、Dependabot の次の定期実行（月曜）を待たずに手で上げることにしました。
- 範囲内の最新に上げました: hono 4.13.26 → 4.13.28、vite 8.4.2 → 8.4.5（rolldown 1.4.0 → 1.5.1、@oxc-project/types 0.161.0 → 0.163.0）、typescript 7.0.2 → 7.1.2、@types/react 19.3.3 → 19.3.4。
- `npm ls hono` で、Void が使う hono も同じ 4.13.28 の 1 つにまとまっていることを確かめました。
- `npm run typecheck`・`npm run build` が通り、`npm run dev` で主なページの表示とテーマの切り替えが動くことを確かめました。

## 判断と理由

- hono はメジャーの 5 に上げません。Void が ^4 を使っていて、アプリだけ上げると Worker に hono が 2 つ入るためです（`.github/dependabot.yml` の ignore と同じ理由）。
- void と @void/react は 1.14.0 → 1.19.1 と差が大きく、フレームワーク本体の更新なので、変更点を読んでから別に上げます。
- `npm install <pkg>` は package.json の並びを並べ替えるので、元の並びのまま版だけ書き換えました。

## つまずき

- Dependabot は、まとめ PR の一部を別の PR で上げると、残りの更新ごと PR を閉じます。セキュリティ修正が入った PR が消えるので、閉じられたら中身を確かめて拾い直す必要があります。

## ブログに使えそうな話

- Dependabot のまとめ PR が、1 つの更新で丸ごと閉じられる話。

## 関連

- Dependabot PR #104（閉じられたまとめ PR）
- PR #106
