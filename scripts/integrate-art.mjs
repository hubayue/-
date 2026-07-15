import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

function replaceOnce(source, target, replacement, label) {
  const index = source.indexOf(target);
  if (index < 0) throw new Error(`无法应用美术补丁：${label}`);
  if (source.indexOf(target, index + target.length) >= 0) {
    throw new Error(`美术补丁目标不唯一：${label}`);
  }

  return `${source.slice(0, index)}${replacement}${source.slice(index + target.length)}`;
}

const ART_BOOTSTRAP = `

/* ---------- 轻量美术资源层 ---------- */
const ART_ASSET_PATHS = Object.freeze({
  battleBg: "assets/maps/battle-bg.jpg",
  heroes: Object.freeze({
    zhangfei: "assets/heroes/zhangfei.png", luxun: "assets/heroes/luxun.png",
    lvbu: "assets/heroes/lvbu.png", taishici: "assets/heroes/taishici.png",
    xuchu: "assets/heroes/xuchu.png", weiyan: "assets/heroes/weiyan.png",
    zhouyu: "assets/heroes/zhouyu.png", zhugeliang: "assets/heroes/zhugeliang.png",
    zhoutai: "assets/heroes/zhoutai.png", huatuo: "assets/heroes/huatuo.png",
    xiaoqiao: "assets/heroes/xiaoqiao.png", huanggai: "assets/heroes/huanggai.png",
    xuhuang: "assets/heroes/xuhuang.png", huangyueying: "assets/heroes/huangyueying.png",
    caiwenji: "assets/heroes/caiwenji.png", zhurong: "assets/heroes/zhurong.png",
    wutugu: "assets/heroes/wutugu.png", simayi: "assets/heroes/simayi.png",
    yanyan: "assets/heroes/yanyan.png", caohong: "assets/heroes/caohong.png",
    zhangjiao: "assets/heroes/zhangjiao.png",
  }),
});
function preloadArtImage(src) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  return image;
}
const ART = {
  battleBg: preloadArtImage(ART_ASSET_PATHS.battleBg),
  heroes: Object.fromEntries(Object.entries(ART_ASSET_PATHS.heroes).map(([id, src]) => [id, preloadArtImage(src)])),
};
function artImageReady(image) {
  return !!(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
}
function drawImageCover(image, x, y, w, h) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale, sh = h / scale;
  const sx = (image.naturalWidth - sw) / 2, sy = (image.naturalHeight - sh) / 2;
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}
function drawBattleBackground() {
  if (!artImageReady(ART.battleBg)) return false;
  ctx.save();
  ctx.globalAlpha = 0.58;
  drawImageCover(ART.battleBg, 0, 0, W, H);
  ctx.restore();
  return true;
}
function drawHeroPortrait(id, cx, cy, r, { alpha = 1, scale = 1.18 } = {}) {
  const image = ART.heroes[id];
  if (!artImageReady(image)) return false;
  const box = r * 2 * scale;
  const imageScale = Math.min(box / image.naturalWidth, box / image.naturalHeight);
  const dw = image.naturalWidth * imageScale, dh = image.naturalHeight * imageScale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, cx - dw / 2, cy - dh / 2, dw, dh);
  ctx.restore();
  return true;
}`;

const AUTOMATION_BRIDGE = `
function visibleAutomationState() {
  const cards = state.cards ? state.cards.map((card, index) => ({
    index,
    title: card.title,
    hero: card.unitType ? card.unitType.name : null,
  })) : [];
  const units = allUnits().map((unit) => ({
    id: unit.type.id,
    name: unit.type.name,
    level: unit.level,
    hp: Math.max(0, Math.round(unit.hp)),
  }));
  const enemies = (state.enemies || []).map((enemy) => ({
    name: enemy.boss ? enemy.bossName : enemy.face,
    boss: !!enemy.boss,
    hp: Math.max(0, Math.round(enemy.hp)),
  }));
  return {
    coordinateSystem: "canvas origin top-left; x right; y down; logical size 480x" + H,
    gameplayVersion: GAMEPLAY_BASE_VERSION,
    showcaseVersion: SHOWCASE_VERSION,
    phase: state.phase,
    wave: state.wave || 0,
    cards,
    units,
    enemies,
    art: {
      backgroundReady: artImageReady(ART.battleBg),
      heroReady: Object.values(ART.heroes).filter(artImageReady).length,
      heroTotal: Object.keys(ART.heroes).length,
    },
  };
}
window.render_game_to_text = () => JSON.stringify(visibleAutomationState());
window.advanceTime = (ms) => {
  const safeMs = Math.max(0, Math.min(Number(ms) || 0, 10000));
  const steps = Math.max(1, Math.ceil(safeMs / 16.6667));
  const dt = safeMs / steps / 1000;
  for (let step = 0; step < steps; step++) {
    if (state.phase === "play" && !state.cards && !state.inspect && !state.ultConfirm && !lordPop && !showShop && !showAch && !showSocial) {
      for (let i = 0; i < state.speed; i++) update(dt);
    } else {
      state.time += dt;
      updateFx(dt);
    }
  }
  draw();
  return window.render_game_to_text();
};
window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "f" && !document.fullscreenElement) canvas.requestFullscreen?.();
});
`;

export function integrateArt(source) {
  if (source.includes("const ART_ASSET_PATHS = Object.freeze")) return source;

  let output = source;
  output = replaceOnce(
    output,
    'const ctx = canvas.getContext("2d");',
    `const ctx = canvas.getContext("2d");${ART_BOOTSTRAP}`,
    "资源加载入口",
  );
  output = replaceOnce(
    output,
    `  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 烽烟点缀`,
    `  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  drawBattleBackground();

  // 烽烟点缀`,
    "战斗背景",
  );
  output = replaceOnce(
    output,
    `  ctx.fillStyle = "#3a3024";
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  drawNameDisc(t.cls === "egg" ? "蛋" : t.cls === "dragon" ? "龍" : t.name, 21, 0, 1, heroLv(t.id) >= MILE_STAR2);`,
    `  ctx.fillStyle = "#3a3024";
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  const hasPortrait = drawHeroPortrait(t.id, 0, 0, 21, { scale: 1.25 });
  if (!hasPortrait) drawNameDisc(t.cls === "egg" ? "蛋" : t.cls === "dragon" ? "龍" : t.name, 21, 0, 1, heroLv(t.id) >= MILE_STAR2);`,
    "战斗单位头像",
  );
  output = replaceOnce(
    output,
    `      ctx.beginPath();
      ctx.arc(x + rc.w / 2, y + 34, 20, 0, Math.PI * 2);
      ctx.stroke();
      drawNameDisc(card.unitType.name, 20, x + rc.w / 2, y + 35, heroLv(card.unitType.id) >= MILE_STAR2);`,
    `      ctx.beginPath();
      ctx.arc(x + rc.w / 2, y + 34, 20, 0, Math.PI * 2);
      ctx.stroke();
      const hasPortrait = drawHeroPortrait(card.unitType.id, x + rc.w / 2, y + 34, 20, { scale: 1.2 });
      if (!hasPortrait) drawNameDisc(card.unitType.name, 20, x + rc.w / 2, y + 35, heroLv(card.unitType.id) >= MILE_STAR2);`,
    "选牌头像",
  );
  output = replaceOnce(
    output,
    `  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  drawNameDisc(g.name, r, cx, cy + 1, heroLv(g.id) >= MILE_STAR2);`,
    `  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const hasPortrait = drawHeroPortrait(g.id, cx, cy, r, { alpha: dim ? 0.8 : 1, scale: 1.2 });
  if (!hasPortrait) drawNameDisc(g.name, r, cx, cy + 1, heroLv(g.id) >= MILE_STAR2);`,
    "图鉴头像",
  );
  output = replaceOnce(
    output,
    `  // 边框：三角属性色（v6.0）——贼是什么系一眼可辨
  ctx.strokeStyle = e.tri && ELEMENTS[e.tri] ? ELEMENTS[e.tri].color : "rgba(60,50,30,.7)";`,
    `  const hasBossPortrait = e.boss && e.bossName && e.bossName.includes("张角")
    ? drawHeroPortrait("zhangjiao", 0, 0, e.r, { scale: 1.16 }) : false;
  // 边框：三角属性色（v6.0）——贼是什么系一眼可辨
  ctx.strokeStyle = e.tri && ELEMENTS[e.tri] ? ELEMENTS[e.tri].color : "rgba(60,50,30,.7)";`,
    "张角首领头像",
  );
  output = replaceOnce(
    output,
    `  const fcs = [...e.face].length;
  const ffs = fcs >= 3 ? e.r * 0.58 : fcs === 2 ? e.r * 0.74 : e.r * 1.0;
  ctx.font = \`bold \${Math.round(ffs)}px sans-serif\`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(0,0,0,.65)";
  ctx.lineWidth = 3;
  ctx.strokeText(e.face, 0, 2);
  ctx.fillStyle = e.boss ? "#ffd24a" : "#fff";
  ctx.fillText(e.face, 0, 2);`,
    `  if (!hasBossPortrait) {
    const fcs = [...e.face].length;
    const ffs = fcs >= 3 ? e.r * 0.58 : fcs === 2 ? e.r * 0.74 : e.r * 1.0;
    ctx.font = \`bold \${Math.round(ffs)}px sans-serif\`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "rgba(0,0,0,.65)";
    ctx.lineWidth = 3;
    ctx.strokeText(e.face, 0, 2);
    ctx.fillStyle = e.boss ? "#ffd24a" : "#fff";
    ctx.fillText(e.face, 0, 2);
  }`,
    "首领文字回退",
  );
  output = replaceOnce(
    output,
    "_uiReady = true;   // v7.21.0 常量全声明完毕",
    `${AUTOMATION_BRIDGE}_uiReady = true;   // v7.21.0 常量全声明完毕`,
    "可观测状态桥接",
  );

  return output;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fileIndex = process.argv.indexOf("--file");
  if (fileIndex < 0 || !process.argv[fileIndex + 1]) {
    throw new Error("用法：node scripts/integrate-art.mjs --file <index.html>");
  }

  const filePath = resolve(process.argv[fileIndex + 1]);
  const source = await readFile(filePath, "utf8");
  const output = integrateArt(source);
  await writeFile(filePath, output, "utf8");
  console.log(JSON.stringify({ filePath, changed: output !== source }, null, 2));
}
