(function initAnimatedShowcase(global) {
  "use strict";

  const manifest = global.ANIMATED_SHOWCASE_ASSETS;
  const imageCache = new Map();
  // 动画帧比原圆盘头像更大，角标必须独立布局，避免压住武将头部和下方星级。
  const animatedBadgeLayout = Object.freeze({
    profession: Object.freeze({ x: 34, y: -30, radius: 10, textY: -29 }),
    element: Object.freeze({ x: -34, y: -30, radius: 10, textY: -29 }),
  });

  function preload(spec) {
    if (!spec || !spec.src) return null;
    if (imageCache.has(spec.src)) return imageCache.get(spec.src);
    const image = new Image();
    image.decoding = "async";
    image.src = spec.src;
    imageCache.set(spec.src, image);
    return image;
  }

  function imageReady(image) {
    return !!(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function heroIds() {
    return Object.keys(manifest.heroes);
  }

  function readyHeroIds() {
    return heroIds().filter((heroId) => imageReady(preload(manifest.heroes[heroId])));
  }

  function pendingHeroIds() {
    return heroIds().filter((heroId) => !preload(manifest.heroes[heroId]).complete);
  }

  function missingHeroIds() {
    return heroIds().filter((heroId) => {
      const image = preload(manifest.heroes[heroId]);
      return image.complete && !imageReady(image);
    });
  }

  function badgeLayout() {
    return animatedBadgeLayout;
  }

  function frameIndex(animationName, elapsedSeconds) {
    const animation = manifest.animations[animationName] || manifest.animations.idle;
    const frames = manifest.framesPerAnimation;
    const duration = Math.max(0.001, animation.duration);
    const elapsed = Math.max(0, Number(elapsedSeconds) || 0);
    const ratio = animation.loop ? (elapsed % duration) / duration : Math.min(1, elapsed / duration);
    return Math.min(frames - 1, Math.floor(ratio * frames + 1e-9));
  }

  function heroAnimation(unit) {
    if (Number.isFinite(unit.hp) && unit.hp <= 0) return "dead";
    if ((unit.animAttackT || 0) > 0) return "attack";
    if ((unit.hurtFlash || 0) > 0) return "hurt";
    return "idle";
  }

  function monsterAnimation(enemy) {
    if (enemy.dead || Number.isFinite(enemy.hp) && enemy.hp <= 0) return "dead";
    if ((enemy.animAttackT || 0) > 0) return "attack";
    if ((enemy.hitFlash || 0) > 0) return "hurt";
    return "run";
  }

  function monsterIdFor(enemy) {
    if (enemy.visualVariant && manifest.monsters[enemy.visualVariant]) return enemy.visualVariant;
    if (enemy.boss) return "M_10003";
    if (["cata", "ram"].includes(enemy.special)) return "M_10005";
    if (enemy.big) return "M_10004";
    if (enemy.cls === "archer" || ["healer", "shaman", "banner"].includes(enemy.special)) return "M_10002";
    return "M_10001";
  }

  function drawSprite(ctx, spec, x, y, size, animationName, elapsedSeconds, flipX) {
    if (!spec) return false;
    const image = preload(spec);
    if (!imageReady(image)) return false;
    const animation = manifest.animations[animationName] || manifest.animations.idle;
    const cell = manifest.cellSize;
    const frame = frameIndex(animationName, elapsedSeconds);

    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, frame * cell, animation.row * cell, cell, cell, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
  }

  function drawHero(ctx, heroId, x, y, size, animationName, elapsedSeconds) {
    return drawSprite(ctx, manifest.heroes[heroId], x, y, size, animationName, elapsedSeconds, false);
  }

  function drawMonster(ctx, enemy, x, y, size, animationName, elapsedSeconds) {
    return drawSprite(ctx, manifest.monsters[monsterIdFor(enemy)], x, y, size, animationName, elapsedSeconds, false);
  }

  function drawProjectile(ctx, bullet) {
    const large = bullet.r >= 8 || bullet.splash || bullet.burn;
    const spec = manifest.effects[large ? "projectile-large" : "projectile-small"];
    const image = preload(spec);
    if (!imageReady(image)) return false;
    const size = large ? Math.max(24, bullet.r * 3.6) : Math.max(18, bullet.r * 2.8);
    const angle = Math.atan2(bullet.vy || 0, bullet.vx || 1);

    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.shadowColor = bullet.color || "#ffe6a0";
    ctx.shadowBlur = large ? 10 : 5;
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
  }

  function drawHitEffect(ctx, hit) {
    const image = preload(manifest.effects.hit);
    if (!imageReady(image)) return false;
    const progress = Math.max(0, Math.min(1, 1 - hit.life / hit.maxLife));
    const size = 24 + progress * 28;

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.translate(hit.x, hit.y);
    ctx.rotate(progress * 1.8);
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
    return true;
  }

  for (const group of [manifest.heroes, manifest.monsters, manifest.effects]) {
    for (const spec of Object.values(group)) preload(spec);
  }

  global.AnimatedShowcase = Object.freeze({
    frameIndex,
    heroAnimation,
    monsterAnimation,
    monsterIdFor,
    heroIds,
    readyHeroIds,
    pendingHeroIds,
    missingHeroIds,
    badgeLayout,
    drawHero,
    drawMonster,
    drawProjectile,
    drawHitEffect,
    readyCount: () => [...imageCache.values()].filter(imageReady).length,
    totalCount: () => imageCache.size,
  });
})(window);
