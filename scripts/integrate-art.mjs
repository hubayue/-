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
});
function preloadArtImage(src) {
  const image = new Image();
  image.decoding = "async";
  image.src = src;
  return image;
}
const ART = {
  battleBg: preloadArtImage(ART_ASSET_PATHS.battleBg),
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
