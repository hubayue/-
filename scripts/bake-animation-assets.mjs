import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import { ANIMATED_HERO_SPECS, ANIMATED_MONSTER_SPECS, EFFECT_SPECS } from "./animation-showcase-config.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const defaultGodot = "C:/Users/admin/.codex/tools/godot-4.5.2/Godot_v4.5.2-stable_win64.exe";

function option(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

function webPath(path) {
  return `assets/animations/${path.replaceAll("\\", "/")}`;
}

async function copySceneDependencies(sourceRoot, tempRoot, spec) {
  const sourceDir = dirname(join(sourceRoot, ...spec.source.split("/")));
  const targetDir = dirname(join(tempRoot, ...spec.source.split("/")));
  await mkdir(dirname(targetDir), { recursive: true });
  await cp(sourceDir, targetDir, {
    recursive: true,
    force: true,
    // .import 指向 ChaoBCLI 自己的缓存；临时工程必须重新生成，不能沿用旧指针。
    filter: (source) => !source.endsWith(".import"),
  });
}

function buildManifest() {
  const common = (spec) => ({ name: spec.name, src: webPath(spec.output) });
  return {
    schemaVersion: 1,
    sourceProject: "ChaoBCLI",
    sourceEngine: "Godot 4.5.2.stable",
    cellSize: 128,
    framesPerAnimation: 8,
    animations: {
      idle: { row: 0, duration: 1.3, loop: true },
      run: { row: 1, duration: 0.6, loop: true },
      attack: { row: 2, duration: 0.7, loop: false },
      hurt: { row: 3, duration: 0.4, loop: false },
      dead: { row: 4, duration: 0.9, loop: false },
    },
    heroes: Object.fromEntries(ANIMATED_HERO_SPECS.map((spec) => [spec.id, common(spec)])),
    monsters: Object.fromEntries(ANIMATED_MONSTER_SPECS.map((spec) => [spec.id, common(spec)])),
    effects: Object.fromEntries(EFFECT_SPECS.map((spec) => [spec.id, common(spec)])),
  };
}

async function main() {
  const sourceRoot = resolve(option("--source-root", "D:/ChaoBCLI"));
  const godot = resolve(option("--godot", process.env.GODOT_4_5_2 || defaultGodot));
  const outputRoot = join(repoRoot, "assets", "animations");
  const tempRoot = await mkdtemp(join(tmpdir(), "sanguo-godot-bake-"));

  try {
    const version = spawnSync(godot, ["--version"], { encoding: "utf8" });
    if (version.status !== 0 || !version.stdout.trim().startsWith("4.5.2.stable")) {
      throw new Error(`正式烘焙必须使用 Godot 4.5.2.stable，当前输出：${version.stdout || version.stderr}`);
    }

    await rm(outputRoot, { recursive: true, force: true });
    await mkdir(outputRoot, { recursive: true });
    await writeFile(join(tempRoot, "project.godot"), "[application]\nconfig/name=\"SanguoAnimationBaker\"\n[display]\nwindow/size/viewport_width=128\nwindow/size/viewport_height=128\n[rendering]\nrenderer/rendering_method=\"gl_compatibility\"\n", "utf8");
    await cp(join(repoRoot, "scripts", "bake-animation-assets.gd"), join(tempRoot, "bake-animation-assets.gd"));

    const actorSpecs = [...ANIMATED_HERO_SPECS, ...ANIMATED_MONSTER_SPECS];
    for (const spec of actorSpecs) await copySceneDependencies(sourceRoot, tempRoot, spec);

    const imported = spawnSync(godot, ["--headless", "--path", tempRoot, "--import", "--quit"], {
      cwd: tempRoot,
      encoding: "utf8",
      timeout: 120_000,
      maxBuffer: 10 * 1024 * 1024,
    });
    process.stdout.write(imported.stdout || "");
    process.stderr.write(imported.stderr || "");
    if (imported.status !== 0) throw new Error(`Godot 临时资源导入失败，退出码 ${imported.status}`);

    const bakeSpec = actorSpecs.map((spec) => ({
      id: spec.id,
      scene: `res://${spec.source.replaceAll("\\", "/")}`,
      output: join(outputRoot, ...spec.output.split("/")).replaceAll("\\", "/"),
      scale: spec.bakeScale || 1,
      offset_x: spec.bakeOffsetX || 0,
    }));
    await writeFile(join(tempRoot, "bake-spec.json"), JSON.stringify(bakeSpec, null, 2), "utf8");

    // SubViewport 截图需要真实渲染驱动；--headless 会切到 DummyRenderer 并产出全透明图片。
    const bake = spawnSync(godot, ["--path", tempRoot, "--rendering-method", "gl_compatibility", "--script", "res://bake-animation-assets.gd"], {
      cwd: tempRoot,
      encoding: "utf8",
      windowsHide: true,
      timeout: 180_000,
      maxBuffer: 10 * 1024 * 1024,
    });
    process.stdout.write(bake.stdout || "");
    process.stderr.write(bake.stderr || "");
    if (bake.status !== 0) throw new Error(`Godot 烘焙失败，退出码 ${bake.status}`);

    for (const spec of EFFECT_SPECS) {
      const source = join(sourceRoot, ...spec.source.split("/"));
      const target = join(outputRoot, ...spec.output.split("/"));
      await mkdir(dirname(target), { recursive: true });
      await cp(source, target, { force: true });
    }

    const manifest = buildManifest();
    const manifestCode = `window.ANIMATED_SHOWCASE_ASSETS = Object.freeze(${JSON.stringify(manifest, null, 2)});\n`;
    await writeFile(join(outputRoot, "showcase-assets.js"), manifestCode, "utf8");
    const sourceSize = (await readFile(join(outputRoot, "showcase-assets.js"))).byteLength;
    console.log(`动画资源清单已生成（${sourceSize} bytes）`);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

await main();
