// チュートリアルマップを配布用ワールドにまとめる
// 使い方: node tools/tutorial-map/package.mjs <ワールドのコピー元> <出力フォルダ>
// コピー元はサーバーの world フォルダ（停止中）か、stonecut の backup_world で作ったバックアップ。
// 出力: <出力フォルダ>/<WORLD_DIR>/ （シングルプレイの saves にそのまま置ける形）

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const [src, outRoot] = process.argv.slice(2);
if (!src || !outRoot) {
  console.error("usage: node package.mjs <source world> <output folder>");
  process.exit(1);
}
const WORLD_DIR = "MahoTarkov_Tutorial";
const LEVEL_NAME = "魔法タルコフ チュートリアル";
const dst = path.join(outRoot, WORLD_DIR);

fs.rmSync(dst, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });
fs.cpSync(src, dst, { recursive: true });

// サーバー固有・プレイヤー固有のデータを消す
for (const p of ["playerdata", "stats", "advancements", "DIM-1", "DIM1", "level.dat_old", "session.lock"]) {
  fs.rmSync(path.join(dst, p), { recursive: true, force: true });
}

// マップ範囲（x -34..142, z -36..36）のリージョンだけ残す。範囲外は読み込み時に自動生成される
const KEEP = new Set(["r.-1.-1.mca", "r.-1.0.mca", "r.0.-1.mca", "r.0.0.mca"]);
for (const sub of ["region", "entities", "poi"]) {
  const dir = path.join(dst, sub);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (!KEEP.has(f)) fs.rmSync(path.join(dir, f));
}

// level.dat を書き換える（ワールド名・ゲームモード）
const levelPath = path.join(dst, "level.dat");
let nbt = zlib.gunzipSync(fs.readFileSync(levelPath));

function tagHeader(type, name) {
  const n = Buffer.from(name, "utf8");
  const h = Buffer.alloc(3 + n.length);
  h[0] = type; h.writeUInt16BE(n.length, 1); n.copy(h, 3);
  return h;
}
function findOnce(buf, header) {
  const i = buf.indexOf(header);
  if (i < 0 || buf.indexOf(header, i + 1) >= 0) throw new Error("tag not found uniquely: " + header.subarray(3));
  return i + header.length;
}
// 文字列タグ LevelName
{
  const at = findOnce(nbt, tagHeader(8, "LevelName"));
  const oldLen = nbt.readUInt16BE(at);
  const val = Buffer.from(LEVEL_NAME, "utf8"); // NBT は modified UTF-8 だが、BMP の日本語は同じバイト列になる
  const len = Buffer.alloc(2); len.writeUInt16BE(val.length);
  nbt = Buffer.concat([nbt.subarray(0, at), len, val, nbt.subarray(at + 2 + oldLen)]);
}
// int タグ GameType = 2（アドベンチャー）
nbt.writeInt32BE(2, findOnce(nbt, tagHeader(3, "GameType")));
// byte タグ allowCommands = 0（チート無効）
nbt[findOnce(nbt, tagHeader(1, "allowCommands"))] = 0;

fs.writeFileSync(levelPath, zlib.gzipSync(nbt));

fs.writeFileSync(
  path.join(outRoot, "README.txt"),
  `魔法タルコフ チュートリアル（テスト版）

■ 動作環境
  Minecraft Java Edition 1.20.1

■ 導入方法
  1. zip を展開し、「${WORLD_DIR}」フォルダを Minecraft の saves フォルダに入れる
     （Windows: %APPDATA%\\.minecraft\\saves）
  2. Minecraft 1.20.1 を起動し、シングルプレイで「${LEVEL_NAME}」を選ぶ

■ 内容
  森の中で目を覚まし、異界の図書館に入るまでの短いチュートリアルです。
  アイテムの拾い方 / インベントリ / ポーションでの回復 / 魔法の紙 を体験できます。

■ 注意
  ・テスト版です。グリッド式インベントリと魔法の詠唱は開発中のため、仮の表示になっています。
  ・最初からやり直す場合は、ワールドをコピーし直してください。
`,
  "utf8",
);
console.log("packaged to " + dst);
