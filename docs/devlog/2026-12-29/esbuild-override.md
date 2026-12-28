# 開発用の esbuild を安全な版に寄せる

- 日付: 2026-12-29
- PR: #112
- スレッド: 公開中の5つのセキュリティ点検

## ひとことで

drizzle-kit の奥に残っていた esbuild 0.18.20 を、0.25.12 に上げました。GHSA-67mh-4wv8-2f99（中）への対応です。開発用の部品なので、公開中のサイトには入っていません。

## やったこと

- ロックファイルの全パッケージを、GitHub の審査済みの脆弱性一覧（github/advisory-database）と突き合わせました。当たったのは esbuild 0.18.20 の1件です。
- 経路は void → drizzle-kit 0.31.11 → @esbuild-kit/esm-loader → @esbuild-kit/core-utils → esbuild 0.18.20 でした。
- package.json の `overrides` で、@esbuild-kit/core-utils の下の esbuild だけを 0.25.12 にしました。drizzle-kit がすでに使っている版と同じです。
- 作業した環境から npm の registry に出られなかったので、ロックファイルは、同じファイルにある 0.25.12 の記述を写して直しました。`npm ci` と型検査とビルドは、PR の CI で確かめます。
- 直したあとにもう一度突き合わせ、0件になりました。

## 判断と理由

- この脆弱性は、esbuild の開発サーバーが、ほかのサイトからの要求に応答を読ませてしまうものです。@esbuild-kit は esbuild の変換だけを使うので、実害はほぼありません。それでも、警告が残ると新しい警告に気づきにくくなるので直しました。
- esbuild 全体を1つの版にそろえる方法は選びませんでした。vite などが使う版まで変わるためです。
- drizzle-kit が @esbuild-kit を使わなくなったら、この `overrides` は外せます。

## 関連

- https://github.com/advisories/GHSA-67mh-4wv8-2f99
