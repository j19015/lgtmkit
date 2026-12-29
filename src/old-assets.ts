// デプロイの切り替え中と、古いページを開いたままの人のための、JS と CSS の控え。
//
// Workers の版は、自分のビルドのファイルしか持たない。切り替えが行きわたるまでの間は、
// 新しい HTML が読む JS を古い版に（またはその逆に）取りに行き、404 になることがある。
// そこで、デプロイの前にビルドのファイルを R2 に置いておき（scripts/keep-assets.mts）、
// 版の中に無いときはそこから返す（middleware/06.old-assets.ts）。
// 名前に中身のハッシュが入っているので、同じ名前なら中身も同じで、長く置いてかまわない。
//
// このファイルは scripts/ からも読むので、void や cloudflare: のものを import しない

/** R2 の置き場所。画像（images/）とは分ける。外から読めるのは、下の名前に合うものだけ */
export const OLD_ASSETS_PREFIX = "deploy-assets/";

/** デプロイのあとの確認（deploy.yml の Smoke test）で読む、どの版にも入っていないファイル */
export const PROBE_NAME = "old-assets-probe-00000000.js";

// Vite が付ける「名前-ハッシュ8文字.拡張子」だけ。でたらめなパスで R2 を読ませない
const HASHED_NAME = /^[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8}\.(js|css)$/;

const TYPES: Record<string, string> = {
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
};

/** 控えておくファイルの Content-Type。控えないもの（ソースマップなど）は null */
export function assetType(name: string): string | null {
  const ext = HASHED_NAME.exec(name)?.[1];
  return ext ? TYPES[ext] : null;
}

/** /assets/<名前> のうち、控えを探すものの名前。それ以外は null */
export function oldAssetName(path: string): string | null {
  if (!path.startsWith("/assets/")) return null;
  const name = path.slice("/assets/".length);
  return assetType(name) ? name : null;
}
