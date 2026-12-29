// src/old-assets.ts の「控えを探す名前」を、例で確かめる。
// 実行: node scripts/old-assets-check.mts（Node 24）
import { PROBE_NAME, oldAssetName } from "../src/old-assets.ts";

const cases: [path: string, expected: string | null][] = [
  // 実際のビルドの名前（Void 1.20.0・Vite 8.4.6）
  ["/assets/vendor-DBvR2CEf.js", "vendor-DBvR2CEf.js"],
  ["/assets/ImageCard-C0HbPuEJ.css", "ImageCard-C0HbPuEJ.css"],
  ["/assets/_week_--NPQ0l5A.js", "_week_--NPQ0l5A.js"],
  ["/assets/reveal-panel-BPAZ2J--.js", "reveal-panel-BPAZ2J--.js"],
  [`/assets/${PROBE_NAME}`, PROBE_NAME],
  // 控えを探さないもの
  ["/assets/vendor.js", null],
  ["/assets/vendor-DBvR2CEf.js.map", null],
  ["/assets/../images/abc-DBvR2CEf.js", null],
  ["/assets/%2e%2e/abc-DBvR2CEf.js", null],
  ["/assets/", null],
  ["/i/vendor-DBvR2CEf.js", null],
  ["/", null],
];

const bad = cases.filter(([path, expected]) => oldAssetName(path) !== expected);
for (const [path, expected] of bad) console.error(`NG ${path}: ${oldAssetName(path)}（期待: ${expected}）`);
console.log(`${cases.length - bad.length}/${cases.length} 件が期待どおり`);
if (bad.length > 0) process.exit(1);
