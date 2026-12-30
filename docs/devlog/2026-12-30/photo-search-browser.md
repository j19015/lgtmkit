# 写真の検索をブラウザから Commons に送る

- 日付: 2026-12-30
- PR: #（この PR）
- スレッド: Web アプリの安定性と知名度を総点検する

## ひとことで

「作る」で写真を探すと「検索できませんでした。少し待ってからもう一度どうぞ」と出て、ほとんど検索できなくなっていました。原因は Wikimedia Commons が Cloudflare Workers からの検索を「機械の利用」として狭い枠に回していたことです。検索は使う人のブラウザから Commons に直接送るように変え、失敗したときだけサーバーに頼るようにしました。

## やったこと

- Workers Observability で `[photos] search failed` を引いた。エラーはどれも `cirrussearch-too-busy-error`（Search is currently too busy）。
- `/api/photos/search` の応答を数えると、12-28 は 9 回中 8 回が 502 だった。自動収集の cron も前から 8 割ほど失敗していて（#47 でカテゴリからの取得に切り替え済み）、同じ原因だった。
- CSP を強制にした翌日の報告だったが、検索はサーバーから Commons に送っているので CSP とは関係が無い。
- Wikimedia の PoolCounter の設定では、全文検索の枠はふつう 200 本、「GAE・AWS などの外部の自動化」と判定した通信は `CirrusSearch-Automated` の 30 本だけ。Cookie 無しで offset 付きの検索も機械の利用とみなす方向に広げられている（Phabricator T405482）。
- `src/photos.ts` の `searchPhotos` をブラウザでも動くようにした（ブラウザでは `Api-User-Agent` だけを送る）。1 ページ目は `gsroffset` を付けない。
- `pages/create.tsx` は、まずブラウザから Commons を検索し、失敗したら `/api/photos/search` を使う。
- CSP の `connect-src` に `https://commons.wikimedia.org` を足した。
- 利用規約の「記録するもの」に、検索の言葉と IP アドレスが Wikimedia に届くことを足した（版を 2026-12-30.1 に上げた）。

## 判断と理由

- **サーバーで取り直す回数を増やすだけにはしない。** 30 本の枠をほかのクラウド利用者と取り合うので、取り直しても混んでいる時間は抜けられない。
- **ブラウザの結果を信じることにはならない。** 写真を選んで作るときは、サーバーが Commons からライセンスを取り直す（`getPhoto`、全文検索ではなく ID で引くので枠の影響を受けない）。
- **Wikimedia に IP が届くのは前から同じ。** 写真のサムネイルは前から upload.wikimedia.org から読み込んでいる。それでも検索の言葉も届くようになるので、規約に書いた。
- **API と MCP の検索はサーバーのまま。** 使う側がサーバーなので、ブラウザに移せない。

## つまずき

- クラウドの作業環境からは commons.wikimedia.org に繋がらず、ブラウザからの検索はデプロイ後に本番で確かめた。

## 関連

- CSP を強制にした記録: [../2026-12-29/csp-enforce.md](../2026-12-29/csp-enforce.md)
