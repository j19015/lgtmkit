// ビルドした JS・CSS を R2 に控える（理由は src/old-assets.ts）。deploy.yml が、デプロイの前に動かす。
// 先に置くのは、切り替えの途中で古い版に来た新しいファイルの要求にも答えるため。
//
// 実行: npm run build && node scripts/keep-assets.mts（Node 24）
// 環境変数: CLOUDFLARE_API_TOKEN（R2 の編集）、CLOUDFLARE_ACCOUNT_ID
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { OLD_ASSETS_PREFIX, PROBE_NAME, assetType } from "../src/old-assets.ts";

// ブラウザに配るファイルだけの場所。サーバーのコード（隣の bundle/）は控えない
const DIR = ".cloudflare/output/v1/workers/default/assets/assets";
const BUCKET = "lgtm-generator-images";
const PARALLEL = 8;
const TRIES = 3;

const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!token || !account) throw new Error("CLOUDFLARE_API_TOKEN と CLOUDFLARE_ACCOUNT_ID が要ります");

async function put(name: string, body: Uint8Array<ArrayBuffer>): Promise<void> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${BUCKET}/objects/${OLD_ASSETS_PREFIX}${name}`;
  for (let i = 1; ; i++) {
    let reason: string;
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": assetType(name) ?? "application/octet-stream" },
        body,
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) return;
      reason = `HTTP ${res.status} ${(await res.text()).slice(0, 200)}`;
    } catch (err) {
      reason = err instanceof Error ? err.message : String(err);
    }
    if (i === TRIES) throw new Error(`${name} を控えられませんでした: ${reason}`);
    await new Promise((r) => setTimeout(r, i * 2_000));
  }
}

const names = (await readdir(DIR)).filter((n) => assetType(n));
// Void や Vite が出力の場所や名前の付け方を変えたら、控えが空のまま通らないように止める
if (names.length === 0) throw new Error(`${DIR} に控えるファイルがありません`);

const queue = [...names];
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) await put(name, new Uint8Array(await readFile(join(DIR, name))));
  }),
);
await put(PROBE_NAME, new TextEncoder().encode("export {};\n"));
console.log(`${names.length} 個のファイルを R2 に控えました`);
