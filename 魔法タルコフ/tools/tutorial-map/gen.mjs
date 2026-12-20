// チュートリアルマップ生成スクリプト
// 使い方: node tools/tutorial-map/gen.mjs <サーバーの world フォルダ>
// world/datapacks/maho_tutorial にデータパックを書き出す。
// サーバーで `reload` → `function maho:build` → `function maho:reset` を実行するとマップが完成する。
//
// レイアウト（+X 方向に一本道、全長約 130 ブロック）
//   x=0    目覚め（森の中の空き地、スポーン地点）
//   x=22   アイテムの拾い方（地面のポーション + 樽）→ 拾うとグリッドインベントリの説明
//   x=45   茨で負傷 → ポーションで回復
//   x=66   古い祭壇：魔法の紙と杖
//   x=100  異界の図書館（入るとチュートリアル完了）

import fs from "node:fs";
import path from "node:path";

const worldDir = process.argv[2];
if (!worldDir) {
  console.error("usage: node gen.mjs <world folder>");
  process.exit(1);
}
const packDir = path.join(worldDir, "datapacks", "maho_tutorial");

// ---- 乱数（再実行しても同じ森になるよう固定シード） ----
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261220);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

// ---- 座標定数 ----
const G = -61;          // 地表（草ブロック）の高さ
const S = -60;          // 地表の上（設置面）
const AREA = { x0: -30, x1: 138, z0: -32, z1: 32 };
const LIB = { x0: 100, x1: 130, z0: -14, z1: 14, y0: -61, y1: -44 };

const zc = (x) => (x >= 86 ? 0 : Math.round(2.5 * Math.sin(x / 14))); // 道の中心
const clearings = [
  { x: 0, z: 0, r: 8 },   // 目覚め
  { x: 22, z: 4, r: 6 },  // 拾う
  { x: 45, z: 0, r: 5 },  // 負傷
  { x: 66, z: -6, r: 7 }, // 祭壇
  { x: 93, z: 0, r: 7 },  // 図書館前
];
const onPath = (x, z, w) => x >= -4 && x <= 100 && Math.abs(z - zc(x)) <= w;
const inClearing = (x, z, pad = 0) =>
  clearings.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 <= (c.r + pad) ** 2);
const nearLibrary = (x, z, pad = 0) =>
  x >= LIB.x0 - 6 - pad && x <= LIB.x1 + 4 + pad && z >= LIB.z0 - 4 - pad && z <= LIB.z1 + 4 + pad;

const build = [];
const cmd = (s) => build.push(s);
const setb = (x, y, z, b) => cmd(`setblock ${x} ${y} ${z} ${b}`);
const fill = (x0, y0, z0, x1, y1, z1, b, mode = "") =>
  cmd(`fill ${x0} ${y0} ${z0} ${x1} ${y1} ${z1} ${b}${mode ? " " + mode : ""}`);

// ================= 地面 =================
const ground = new Map(); // "x,z" -> 地表ブロック
for (let x = AREA.x0; x <= AREA.x1; x++) {
  for (let z = AREA.z0; z <= AREA.z1; z++) {
    if (nearLibrary(x, z)) continue;
    const r = rnd();
    let b = null;
    if (r < 0.1) b = "podzol";
    else if (r < 0.15) b = "coarse_dirt";
    else if (r < 0.19) b = "moss_block";
    if (b) { setb(x, G, z, b); ground.set(`${x},${z}`, b); }
  }
}
// 道（土の道 → 図書館前は石畳）
for (let x = -4; x <= 99; x++) {
  const c = zc(x);
  if (x < 86) {
    for (let dz = -1; dz <= 1; dz++) setb(x, G, c + dz, "dirt_path");
    if (rnd() < 0.5) setb(x, G, c + (rnd() < 0.5 ? -2 : 2), "coarse_dirt");
  } else {
    for (let dz = -2; dz <= 2; dz++)
      setb(x, G, dz, pick(["stone_bricks", "stone_bricks", "mossy_stone_bricks", "cracked_stone_bricks", "cobblestone"]));
  }
}

// 下草
for (let x = AREA.x0; x <= AREA.x1; x++) {
  for (let z = AREA.z0; z <= AREA.z1; z++) {
    if (nearLibrary(x, z) || onPath(x, z, 1)) continue;
    if (x >= 86 && x <= 100 && Math.abs(z) <= 2) continue;
    const r = rnd();
    if (r < 0.22) setb(x, S, z, "grass");
    else if (r < 0.29) setb(x, S, z, "fern");
    else if (r < 0.31) { setb(x, S, z, "large_fern[half=lower]"); setb(x, S + 1, z, "large_fern[half=upper]"); }
    else if (r < 0.315) setb(x, S, z, pick(["brown_mushroom", "red_mushroom"]));
    else if (r < 0.32 && !inClearing(x, z)) setb(x, S, z, pick(["lily_of_the_valley", "blue_orchid", "allium"]));
  }
}

// ================= 木 =================
const trees = [];
const tryTree = (x, z) => {
  if (onPath(x, z, 4) || inClearing(x, z, 2) || nearLibrary(x, z)) return;
  if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 16)) return;
  const r = rnd();
  const type = r < 0.4 ? "dark_oak" : r < 0.65 ? "oak" : r < 0.8 ? "fancy_oak" : "birch";
  trees.push({ x, z, type });
};
for (let i = 0; i < 6000; i++) {
  tryTree(AREA.x0 + Math.floor(rnd() * (AREA.x1 - AREA.x0 + 1)), AREA.z0 + Math.floor(rnd() * (AREA.z1 - AREA.z0 + 1)));
}
for (const t of trees) cmd(`place feature minecraft:${t.type} ${t.x} ${S} ${t.z}`);

// 岩・倒木
for (const [x, z] of [[-14, 12], [10, -12], [34, 14], [52, -13], [78, 12], [-8, -18], [60, 18]]) {
  if (!onPath(x, z, 3)) cmd(`place feature minecraft:forest_rock ${x} ${S} ${z}`);
}
fill(3, S, -5, 6, S, -5, "oak_log[axis=x]");        // 目覚め地点の倒木
setb(7, S, -5, "brown_mushroom");
fill(38, S, 6, 38, S, 9, "dark_oak_log[axis=z]");
fill(56, S, 5, 59, S, 5, "birch_log[axis=x]");

// 外周の見えない壁
fill(AREA.x0 - 2, S, AREA.z0 - 2, AREA.x1 + 2, S + 30, AREA.z0 - 2, "barrier");
fill(AREA.x0 - 2, S, AREA.z1 + 2, AREA.x1 + 2, S + 30, AREA.z1 + 2, "barrier");
fill(AREA.x0 - 2, S, AREA.z0 - 2, AREA.x0 - 2, S + 30, AREA.z1 + 2, "barrier");
fill(AREA.x1 + 2, S, AREA.z0 - 2, AREA.x1 + 2, S + 30, AREA.z1 + 2, "barrier");

// ================= 各ステーション =================
// 目覚め：苔のじゅうたん
for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++)
  if (x * x + z * z <= 5 && !(x === 0 && z === 0)) setb(x, S, z, "moss_carpet");

// 拾う：倒れた旅人の荷物
setb(24, S, 6, "barrel[facing=up]");
setb(25, S, 7, "cobweb");
setb(23, S, 7, "skeleton_skull[rotation=6]");
setb(25, S, 5, "lantern");

// 負傷：茨の茂み（道の両脇）
for (let x = 42; x <= 50; x++) {
  for (const z of [-4, -3, -2, 2, 3, 4]) if (rnd() < 0.7) setb(x, S, z, "sweet_berry_bush[age=3]");
}

// 祭壇（道の北側）
for (let x = 63; x <= 69; x++) for (let z = -11; z <= -6; z++)
  setb(x, S, z, rnd() < 0.3 ? "mossy_stone_brick_slab[type=bottom]" : "stone_brick_slab[type=bottom]");
for (let z = -5; z <= -4; z++) for (let x = 65; x <= 67; x++) setb(x, S, z, "stone_brick_slab[type=bottom]");
setb(65, S, -9, "chiseled_stone_bricks");
setb(67, S, -9, "chiseled_stone_bricks");
fill(63, S, -11, 63, S + 3, -11, "cracked_stone_bricks");
fill(69, S, -11, 69, S + 1, -11, "mossy_stone_bricks");
fill(63, S, -6, 63, S + 2, -6, "mossy_stone_bricks");
fill(69, S, -6, 69, S + 2, -6, "cracked_stone_bricks");
setb(63, S + 4, -11, "soul_lantern");
setb(69, S + 3, -6, "soul_lantern");
setb(66, S, -11, "stone_brick_wall");
setb(66, S + 1, -11, "soul_lantern");

// 図書館前：街灯
for (const x of [89, 95]) for (const z of [-4, 4]) {
  fill(x, S, z, x, S + 2, z, "cobblestone_wall");
  setb(x, S + 3, z, "lantern");
}

// ================= 異界の図書館 =================
const { x0, x1, z0, z1, y0, y1 } = LIB;
fill(x0, y0, z0, x1, y1, z1, "deepslate_bricks", "hollow");
// 床と天井
fill(x0 + 1, y0, z0 + 1, x1 - 1, y0, z1 - 1, "polished_deepslate");
fill(x0 + 1, y1, z0 + 1, x1 - 1, y1, z1 - 1, "dark_oak_planks");
// 柱（壁の外側に張り出す控え壁つき）
for (const x of [100, 103, 108, 114, 120, 126, 130]) for (const z of [z0, z1]) fill(x, y0, z, x, y1, z, "polished_deepslate");
for (const x of [103, 108, 114, 120, 126]) {
  fill(x, y0 + 1, z0 - 1, x, y1 - 2, z0 - 1, "polished_deepslate");
  fill(x, y0 + 1, z1 + 1, x, y1 - 2, z1 + 1, "polished_deepslate");
}
for (const z of [-14, -8, 8, 14]) fill(x0, y0, z, x0, y1, z, "polished_deepslate");
// 窓
for (const wx of [105, 111, 117, 123]) for (const z of [z0, z1]) fill(wx, -53, z, wx + 1, -47, z, "purple_stained_glass");
for (const z of [-11, -10, 10, 11]) fill(x0, -53, z, x0, -47, z, "purple_stained_glass");
// 入口（3 幅のアーチ）と門柱
fill(x0, S, -1, x0, S + 3, 1, "air");
setb(x0, S + 4, 0, "chiseled_deepslate");
for (const z of [-3, 3]) {
  fill(x0 - 1, S, z, x0 - 1, S + 7, z, "polished_deepslate");
  setb(x0 - 2, S + 5, z, `wall_torch[facing=west]`);
}
fill(x0 - 1, S + 8, -3, x0 - 1, S + 8, 3, "deepslate_brick_slab[type=bottom]");
// 屋根（切妻、x 方向に棟）
for (let i = 0; i <= 15; i++) {
  const y = -44 + i;
  if (i < 15) {
    fill(x0 - 1, y, -15 + i, x1 + 1, y, -15 + i, "deepslate_tile_stairs[facing=south]");
    fill(x0 - 1, y, 15 - i, x1 + 1, y, 15 - i, "deepslate_tile_stairs[facing=north]");
    if (i >= 1 && 15 - i - 1 >= -15 + i + 1) {
      fill(x0, y, -15 + i + 1, x0, y, 15 - i - 1, "deepslate_bricks");
      fill(x1, y, -15 + i + 1, x1, y, 15 - i - 1, "deepslate_bricks");
    }
  } else {
    fill(x0 - 1, y, 0, x1 + 1, y, 0, "deepslate_tiles");
  }
}
// 正面の丸窓
for (let dy = -3; dy <= 3; dy++) for (let dz = -3; dz <= 3; dz++)
  if (dy * dy + dz * dz <= 10) setb(x0, -38 + dy, dz, dy * dy + dz * dz <= 2 ? "amethyst_block" : "purple_stained_glass");

// 内装：壁一面の本棚
fill(x0 + 1, S, z0 + 1, x1 - 1, S + 6, z0 + 1, "bookshelf");
fill(x0 + 1, S, z1 - 1, x1 - 1, S + 6, z1 - 1, "bookshelf");
fill(x0 + 1, S, z0 + 2, x0 + 1, S + 6, -3, "bookshelf");
fill(x0 + 1, S, 3, x0 + 1, S + 6, z1 - 2, "bookshelf");
fill(x1 - 1, S, z0 + 2, x1 - 1, S + 10, z1 - 2, "bookshelf");
// 書架の列
for (const z of [-9, 9]) { fill(104, S, z, 112, S + 4, z, "bookshelf"); fill(116, S, z, 124, S + 4, z, "bookshelf"); }
for (const z of [-5, 5]) { fill(106, S, z, 111, S + 2, z, "bookshelf"); fill(117, S, z, 122, S + 2, z, "bookshelf"); }
for (const z of [-9, 9]) for (const x of [104, 112, 116, 124]) setb(x, S + 5, z, "lantern");
// 赤い絨毯
fill(x0 + 1, S, -1, 124, S, 1, "red_carpet");
// シャンデリア
for (const x of [109, 119]) {
  fill(x, -47, 0, x, -45, 0, "chain");
  setb(x, -48, 0, "lantern[hanging=true]");
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) setb(x + dx, -47, dz, "lantern[hanging=true]");
}
// 奥：研究机
fill(126, S, -2, 126, S, 2, "dark_oak_slab[type=top]");
setb(126, S + 1, -2, "candle[candles=3,lit=true]");
setb(126, S + 1, 2, "candle[candles=2,lit=true]");
setb(127, S, 0, "lectern[facing=west]");
setb(126, S, -5, "enchanting_table");
setb(126, S, 5, "brewing_stand");
// 見えない光源
for (const x of [104, 112, 120, 127]) for (const z of [-11, 0, 11]) setb(x, -50, z, "light[level=13]");

// ================= データパック出力 =================
const T = (s) => JSON.stringify(s);
const tut = (msg) =>
  `tellraw @s [{"text":"[チュートリアル] ","color":"gold"},${T({ text: msg, color: "white" })}]`;
const dev = (msg) => `tellraw @s ${T({ text: msg, color: "gray", italic: true })}`;

const POTION = `minecraft:potion{Potion:"minecraft:healing",display:{Name:'{"text":"治癒のポーション","italic":false}'}}`;
const PAPER = `minecraft:paper{maho_spell:"tomoshibi",display:{Name:'{"text":"魔法の紙『灯火』","color":"gold","italic":false}',Lore:['{"text":"小さな火を灯す、初歩の魔法","color":"gray","italic":false}']}}`;
const WAND = `minecraft:stick{maho_wand:1b,display:{Name:'{"text":"魔法の杖","color":"aqua","italic":false}'}}`;
const itemNbt = (id, nbt) => `{id:"${id}",Count:1b${nbt ? ",tag:" + nbt : ""}}`;
const splitItem = (s) => { const i = s.indexOf("{"); return [s.slice(0, i), s.slice(i)]; };
const [potionId, potionTag] = splitItem(POTION);
const [paperId, paperTag] = splitItem(PAPER);
const [wandId, wandTag] = splitItem(WAND);

const LIB_SEL = `x=102,y=-61,z=-13,dx=27,dy=17,dz=26`;

const files = {
  "pack.mcmeta": T({ pack: { pack_format: 15, description: "魔法タルコフ チュートリアルマップ" } }),
  "data/minecraft/tags/functions/load.json": T({ values: ["maho:load"] }),
  "data/minecraft/tags/functions/tick.json": T({ values: ["maho:tick"] }),
  "data/maho/functions/build.mcfunction": build.join("\n"),
  "data/maho/functions/load.mcfunction": [
    "gamerule doMobSpawning false",
    "gamerule doDaylightCycle false",
    "gamerule doWeatherCycle false",
    "gamerule naturalRegeneration false",
    "gamerule spawnRadius 0",
    "setworldspawn 0 -60 0",
  ].join("\n"),
  "data/maho/functions/tick.mcfunction": [
    "execute as @a[tag=!t_wake] at @s run function maho:step_wake",
    "execute as @a[tag=!t_pick,x=15,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_pick",
    `execute as @a[tag=!t_inv] if entity @s[nbt={Inventory:[{id:"${potionId}"}]}] run function maho:step_inv`,
    "execute as @a[tag=!t_hurt,x=44,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_hurt",
    "execute as @a[tag=!t_magic,x=59,y=-70,z=-40,dx=200,dy=60,dz=80] at @s run function maho:step_magic",
    `execute as @a[tag=!t_paper] if entity @s[nbt={Inventory:[{tag:{maho_spell:"tomoshibi"}}]}] run function maho:step_paper`,
    `execute as @a[tag=!t_lib,${LIB_SEL}] at @s run function maho:step_lib`,
  ].join("\n"),
  "data/maho/functions/step_wake.mcfunction": [
    "tag @s add t_wake",
    "gamemode adventure @s",
    "tp @s 0 -60 0 -90 0",
    "effect give @s blindness 3 0 true",
    "title @s times 20 60 20",
    `title @s title ${T({ text: "……ここは？", color: "gray" })}`,
    `title @s subtitle ${T({ text: "森の奥に建物が見える。道なりに進もう", color: "white" })}`,
  ].join("\n"),
  "data/maho/functions/step_pick.mcfunction": [
    "tag @s add t_pick",
    `title @s actionbar ${T({ text: "地面に何か落ちている", color: "yellow" })}`,
    tut("アイテムの拾い方：地面のアイテムは近づくだけで拾える。箱や樽は右クリックで開いて取り出す。"),
  ].join("\n"),
  "data/maho/functions/step_inv.mcfunction": [
    "tag @s add t_inv",
    tut("インベントリ：E キーで開く。インベントリはグリッド式で、大きなアイテムほど多くのマスを使う。"),
    dev("（グリッド式インベントリは開発中のため、今は通常のインベントリで表示されます）"),
  ].join("\n"),
  "data/maho/functions/step_hurt.mcfunction": [
    "tag @s add t_hurt",
    "damage @s 6 minecraft:sweet_berry_bush",
    `title @s actionbar ${T({ text: "茨で傷を負った", color: "red" })}`,
    tut("回復：HP は自然には回復しない。ポーションを手に持ち、右クリック長押しで飲もう。"),
    `execute unless entity @s[nbt={Inventory:[{id:"${potionId}"}]}] run give @s ${POTION}`,
  ].join("\n"),
  "data/maho/functions/step_magic.mcfunction": [
    "tag @s add t_magic",
    `title @s actionbar ${T({ text: "古い祭壇に何かある", color: "light_purple" })}`,
    tut("魔法：魔法は自由には使えない。フィールドで「魔法の紙」を見つけると、書かれた魔法が使えるようになる。"),
  ].join("\n"),
  "data/maho/functions/step_paper.mcfunction": [
    "tag @s add t_paper",
    "playsound minecraft:block.enchantment_table.use player @s",
    "title @s times 10 50 20",
    `title @s title ${T({ text: "", color: "gold" })}`,
    `title @s subtitle ${T({ text: "魔法『灯火』が使えるようになった", color: "gold" })}`,
    tut("杖を手に持ち、右クリックで魔法を唱える。杖は祭壇の上にある。"),
    dev("（魔法の詠唱は開発中です）"),
  ].join("\n"),
  "data/maho/functions/step_lib.mcfunction": [
    "tag @s add t_lib",
    "playsound minecraft:block.amethyst_block.chime player @s ~ ~ ~ 1 0.7",
    "title @s times 20 80 30",
    `title @s title ${T({ text: "異界の図書館", color: "light_purple" })}`,
    `title @s subtitle ${T({ text: "チュートリアル完了", color: "white" })}`,
    tut("ここが拠点だ。探索で手に入れたものを持ち帰り、次の探索に備えよう。"),
  ].join("\n"),
  // テスト用：チュートリアルを最初からやり直す
  "data/maho/functions/reset.mcfunction": [
    "kill @e[type=item,tag=maho_item]",
    `summon item 20.5 -60 4.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,Item:${itemNbt(potionId, potionTag)}}`,
    `summon item 65.5 -58.9 -8.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,NoGravity:1b,Glowing:1b,Item:${itemNbt(paperId, paperTag)}}`,
    `summon item 67.5 -58.9 -8.5 {Tags:["maho_item"],Age:-32768s,PickupDelay:0s,NoGravity:1b,Item:${itemNbt(wandId, wandTag)}}`,
    `data modify block 24 -60 6 Items set value [{Slot:13b,${itemNbt(potionId, potionTag).slice(1, -1)}},{Slot:11b,id:"minecraft:bread",Count:3b}]`,
    "tag @a remove t_wake",
    "tag @a remove t_pick",
    "tag @a remove t_inv",
    "tag @a remove t_hurt",
    "tag @a remove t_magic",
    "tag @a remove t_paper",
    "tag @a remove t_lib",
    `clear @a ${potionId}`,
    "clear @a minecraft:paper",
    "clear @a minecraft:stick",
    "clear @a minecraft:bread",
    "effect give @a instant_health 1 5 true",
  ].join("\n"),
};

fs.rmSync(packDir, { recursive: true, force: true });
for (const [rel, content] of Object.entries(files)) {
  const p = path.join(packDir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content + "\n", "utf8");
}
console.log(`trees: ${trees.length}, build commands: ${build.length}`);
console.log(`written to ${packDir}`);
