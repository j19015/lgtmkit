// どのリクエストにも付けるセキュリティのヘッダーと、API の回数の制限（src/limits.ts）。
//
// 回数の制限は、DB を読む前に止めたいので、ログイン状態を調べる middleware（02.viewer）より前に置く。
// 画像の配信（/i/）は数えない。GitHub に貼られた画像は GitHub の camo がまとめて取りに来るため、
// IP で数えると、無関係な人の PR の画像まで止めてしまう
import { defineMiddleware } from "void";
import { env } from "void/env";
import { clientHash } from "../src/ids";
import { LIMITS, limitFor, overLimit } from "../src/limits";
import { isAllowedOrigin, needsOriginCheck } from "../src/origin";
import { originOf } from "../src/present";

export default defineMiddleware(async (c, next) => {
  // ほかのサイトのページから書き込みの API を呼ばせない（src/origin.ts）。拡張（chrome-extension://）は通す
  if (needsOriginCheck(c.req.method, c.req.path)) {
    const from = c.req.header("Origin");
    if (from && !isAllowedOrigin(from, originOf(c.req.url), { extension: true })) {
      const res = c.json({ error: "このサイトの外からは送れません" }, 403);
      res.headers.set("Cache-Control", "no-store");
      setSecurityHeaders(res.headers);
      return res;
    }
  }
  const name = limitFor(c.req.method, c.req.path);
  if (name) {
    const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");
    if (await overLimit(name, `${name}:${who}`)) {
      // MCP のクライアントは JSON-RPC の形でないと中身を読めないので、/mcp だけ形を変える（英語の文で）
      const res =
        c.req.path === "/mcp"
          ? c.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: `Rate limited. Retry after ${LIMITS[name].period} seconds.` } }, 429)
          : c.json({ error: "リクエストが多すぎます。少し待ってからもう一度どうぞ" }, 429);
      res.headers.set("Retry-After", String(LIMITS[name].period));
      res.headers.set("Cache-Control", "no-store");
      res.headers.set("Access-Control-Allow-Origin", "*");
      setSecurityHeaders(res.headers);
      return res;
    }
  }
  await next();
  try {
    setSecurityHeaders(c.res.headers);
  } catch {
    // fetch() の応答などヘッダーを書き換えられないものは、作り直してから付ける
    c.res = new Response(c.res.body, c.res);
    setSecurityHeaders(c.res.headers);
  }
});

function setSecurityHeaders(h: Headers) {
  // https だけで開く（独自ドメインは Cloudflare が証明書を出している）
  h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  h.set("X-Content-Type-Options", "nosniff");
  // ほかのサイトの iframe に入れさせない（クリックジャッキング対策）。古いブラウザ向けに X-Frame-Options も
  h.set("X-Frame-Options", "DENY");
  // ページ（HTML）には読み込み先を絞る CSP を、それ以外（API・画像など）には iframe・<base>・<object> の禁止だけを付ける
  if (h.get("Content-Type")?.startsWith("text/html")) {
    h.set("Content-Security-Policy", CSP_PAGE);
    h.set("Reporting-Endpoints", 'csp="/api/csp-report"');
  } else if (!h.has("Content-Security-Policy")) {
    h.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  }
  // 外のサイトへ移るときは、URL のパスやクエリを渡さない
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  // 使っている仕組みを名乗らない（古い版の弱点を探す手がかりを渡さない）
  h.delete("X-Powered-By");
}

// 2026-12-15〜12-29 の 2 週間「報告だけ」（Report-Only）で試し、正当な違反（thumb.wikimedia.org）を許可に足してから強制にした。
// 違反はこれからも /api/csp-report に届き、Workers のログに `[csp]` で残る（ブラウザ拡張が入れる eval などの報告も混ざる）。
// Void はページに直にスクリプトを書く（データの受け渡しと読み込みの起動）ので、script-src に 'unsafe-inline' が要る。
// それでも、ほかのサイトのスクリプトを読み込ませる攻撃と、ほかのサイトへの送信は止められる。
// - static.cloudflareinsights.com / cloudflareinsights.com: Cloudflare Web Analytics（ゾーンの自動挿入か、CF_WEB_ANALYTICS_TOKEN があれば middleware/03.seo.ts が入れる）
// - upload.wikimedia.org / thumb.wikimedia.org: 「ネットの写真」で選ぶ写真の縮小版（Commons は縮小版を thumb. からも配る。2026-12 に報告で判明）
// - avatars.githubusercontent.com: ログインした人のアイコン
// - commons.wikimedia.org（connect-src）: 「作る」の写真検索をブラウザから送る（src/photos.ts の searchPhotos。サーバーからだと混雑で断られる）
const CSP_PAGE = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://upload.wikimedia.org https://thumb.wikimedia.org https://avatars.githubusercontent.com",
  "font-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com https://commons.wikimedia.org",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "report-uri /api/csp-report",
  "report-to csp",
].join("; ");
