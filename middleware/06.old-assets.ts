// 今の版に無い JS・CSS を、R2 の控えから返す（理由は src/old-assets.ts）。
// 版の中にあるファイルは、これまでどおり Void が返す。R2 を読むのは 404 になるときだけ
import { defineMiddleware } from "void";
import { storage } from "void/storage";
import { OLD_ASSETS_PREFIX, assetType, oldAssetName } from "../src/old-assets";

export default defineMiddleware(async (c, next) => {
  await next();
  if (c.res.status !== 404 || (c.req.method !== "GET" && c.req.method !== "HEAD")) return;
  const name = oldAssetName(c.req.path);
  if (!name) return;
  const obj = await storage.get(OLD_ASSETS_PREFIX + name).catch((err: unknown) => {
    console.error("[old-assets] could not read", name, err instanceof Error ? err.message : err);
    return null;
  });
  if (!obj) return;
  const res = new Response(obj.body, {
    headers: {
      "Content-Type": assetType(name) ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: obj.httpEtag,
    },
  });
  // c.res に入れると、Hono が前の応答（404）のヘッダーを新しい応答に写す。
  // 404 の Cache-Control を持ち込まないよう、いちど空にしてから入れる
  c.res = undefined;
  c.res = res;
});
