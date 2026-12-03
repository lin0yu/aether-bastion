/* 星穹防线 — Canvas 渲染 */
(function (AB) {
  const U = AB.U, C = AB.CFG, A = AB.Assets;
  const R = {};
  R.menuStars = null;
  R.menuT = 0;

  const CARD = {
    pulse: '#66b6ff', mortar: '#ff9a4d', frost: '#8fe6ff',
    tesla: '#b98cff', poison: '#9cff6e', arcane: '#ffcf6a',
  };

  function poly(ctx, pts) {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  }

  function hexPath(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i - Math.PI / 6;
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /* ---------------- menu ---------------- */
  R.initMenu = function () {
    const n = 56;
    R.menuStars = [];
    for (let i = 0; i < n; i++) {
      R.menuStars.push({
        x: Math.random(), y: Math.random(),
        z: 0.3 + Math.random() * 0.9,
        r: 0.6 + Math.random() * 1.8,
        sp: 0.004 + Math.random() * 0.014,
        tw: Math.random() * Math.PI * 2,
      });
    }
  };

  R.drawMenu = function (ctx, view, theme, dt) {
    const W = view.W, H = view.H;
    R.menuT += dt;
    const t = R.menuT;
    A.drawBg(ctx, theme || 'void', W, H, 1.08);
    ctx.save();
    ctx.fillStyle = 'rgba(3,7,14,0.52)';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.44, 0, W * 0.5, H * 0.44, Math.max(W, H) * 0.72);
    g.addColorStop(0, 'rgba(10,20,38,0.05)');
    g.addColorStop(0.55, 'rgba(5,10,20,0.42)');
    g.addColorStop(1, 'rgba(2,4,9,0.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    if (!R.menuStars) R.initMenu();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of R.menuStars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.5 + s.tw);
      const x = (s.x + t * s.sp * s.z) % 1;
      ctx.globalAlpha = 0.14 + 0.5 * tw * s.z;
      ctx.fillStyle = s.z > 0.85 ? '#ffe0a8' : '#9fdcff';
      ctx.beginPath();
      ctx.arc(x * W, s.y * H, s.r * (0.8 + tw * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (W > 760) {
      const cx = W * 0.79, cy = H * 0.46, sz = Math.min(W, H) * 0.52;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.32;
      A.sprite(ctx, 'vfx', 3, 3, cx, cy, sz * 1.05, sz * 1.05, { rot: t * 0.06, blend: 'lighter' });
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.62;
      A.sprite(ctx, 'units', 4, 0, cx, cy + Math.sin(t * 0.8) * 5, sz * 0.62, sz * 0.62, {});
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.16;
      A.sprite(ctx, 'vfx', 0, 2, cx, cy, sz * 0.72, sz * 0.72, { rot: -t * 0.16, blend: 'lighter' });
      ctx.restore();
    }
  };

  /* ---------------- game ---------------- */
  function drawTintEdge(ctx, W, H, color, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, color.replace('ALPHA', alpha.toFixed(3)));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  R.drawGame = function (game, ctx, view) {
    const W = view.W, H = view.H;
    const t = game.time;
    const ch = game.chapter;

    // fullscreen backdrop (slightly darker for readability)
    A.drawBg(ctx, ch.theme, W, H, 1.06, -view.mx * 8, -view.my * 8, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(3,7,15,0.3)';
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.2, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.65, 'rgba(3,7,14,0.12)');
    vg.addColorStop(1, 'rgba(2,4,9,0.78)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const shake = game.shake;
    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;

    ctx.save();
    ctx.translate(view.ox + sx, view.oy + sy);
    ctx.scale(view.scale, view.scale);

    // board glow frame
    ctx.save();
    ctx.strokeStyle = 'rgba(146,193,255,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, C.W - 8, C.H - 8);
    ctx.strokeStyle = ch.color + '55';
    ctx.lineWidth = 3;
    const cl = 34;
    [[0, 0, 1, 1], [C.W, 0, -1, 1], [0, C.H, 1, -1], [C.W, C.H, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * 6, y + dy * cl);
      ctx.lineTo(x + dx * 6, y + dy * 6);
      ctx.lineTo(x + dx * cl, y + dy * 6);
      ctx.stroke();
    });
    ctx.restore();

    // ambient ground pattern
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = ch.color;
    ctx.lineWidth = 1;
    for (let x = 0; x <= C.W; x += C.CELL) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, C.H); ctx.stroke();
    }
    for (let y = 0; y <= C.H; y += C.CELL) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(C.W, y); ctx.stroke();
    }
    ctx.restore();

    drawTerrain(game, ctx, t);
    drawPath(game, ctx, t);

    // resonance links under entities
    drawLinks(game, ctx, t);

    // build pads / ghost
    if (game.buildType) drawPads(game, ctx, t);
    drawRange(game, ctx, t);

    // base + portal
    drawPortal(game, ctx, t);
    drawBase(game, ctx, t);

    // towers sorted with enemies for depth
    const drawList = [];
    game.towers.forEach(x => drawList.push({ y: x.y, kind: 'tower', o: x }));
    game.enemies.forEach(x => drawList.push({ y: x.y, kind: 'enemy', o: x }));
    if (game.hero && !game.hero.dead) drawList.push({ y: game.hero.y, kind: 'hero', o: game.hero });
    drawList.sort((a, b) => a.y - b.y);
    for (const d of drawList) {
      if (d.kind === 'tower') drawTower(game, ctx, d.o, t);
      else if (d.kind === 'enemy') drawEnemy(game, ctx, d.o, t);
      else drawHero(game, ctx, d.o, t);
    }

    drawProjectiles(game, ctx, t);
    drawPools(game, ctx, t);
    drawFx(game, ctx, t);
    drawParticles(game, ctx);
    drawTexts(game, ctx);

    // hover ghost
    if (game.buildType && game.hover) {
      const pad = game.padAt(game.hover.x, game.hover.y);
      if (pad) {
        const def = AB.TOWER_MAP[game.buildType];
        ctx.save();
        ctx.globalAlpha = 0.55;
        A.sprite(ctx, 'units', def.sprite[0], def.sprite[1], pad.x, pad.y, C.CELL * 1.1, C.CELL * 1.1, {});
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, def.stats.range, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // dragging hero indicator
    if (game.draggingHero && game.dragTarget) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#8fd0ff';
      ctx.setLineDash([5, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(game.dragTarget.x, game.dragTarget.y, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // overlays
    if (game.sandstormUntil > game.time) drawSandstorm(ctx, t, C.W, C.H);
    if (game.fx.some(f => f.kind === 'time' && f.life > 0)) drawTimeStop(ctx, t, C.W, C.H);
    if (game.ultAiming) drawAim(ctx, game, t);

    ctx.restore();

    // core damage edge
    if (game.coreFlash > 0) drawTintEdge(ctx, W, H, 'rgba(255,40,70,ALPHA)', game.coreFlash * 0.5);
    if (game.lives > 0 && game.lives <= 5) {
      const pulse = 0.08 + 0.06 * Math.sin(game.realTime * 4);
      drawTintEdge(ctx, W, H, 'rgba(255,40,70,ALPHA)', pulse);
    }

    // subtle scanlines on board
    if (view.scale > 0.5) {
      ctx.save();
      ctx.globalAlpha = 0.04;
      ctx.fillStyle = ch.color;
      for (let y = view.oy; y < view.oy + view.scale * C.H; y += 4) ctx.fillRect(view.ox, y, view.scale * C.W, 1);
      ctx.restore();
    }
  };

  function drawTerrain(game, ctx, t) {
    // hazard decals
    const cols = { slow: '#8fe6ff', burn: '#ff8a4d', speed: '#5ff0ff' };
    for (const [key, type] of game.hazardCells) {
      const [c, r] = key.split(',').map(Number);
      const x = (c + 0.5) * C.CELL, y = (r + 0.5) * C.CELL;
      ctx.save();
      ctx.globalAlpha = type === 'burn' ? 0.55 : 0.4;
      if (type === 'slow') {
        const g = ctx.createRadialGradient(x, y, 4, x, y, C.CELL * 0.58);
        g.addColorStop(0, 'rgba(143,230,255,0.4)');
        g.addColorStop(1, 'rgba(143,230,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 55, y - 55, 110, 110);
        ctx.strokeStyle = '#bff4ff'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.35;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(x - 26 + i * 8, y + 24);
          ctx.lineTo(x - 6 + i * 8, y - 10);
          ctx.lineTo(x + 10 + i * 8, y + 6);
          ctx.stroke();
        }
      } else if (type === 'burn') {
        const g = ctx.createRadialGradient(x, y, 2, x, y, C.CELL * 0.62);
        g.addColorStop(0, 'rgba(255,120,40,0.5)');
        g.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 58, y - 58, 116, 116);
        ctx.strokeStyle = '#ffb070'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t * 3 + c);
        ctx.beginPath();
        ctx.moveTo(x - 28, y + 20);
        ctx.lineTo(x - 8, y - 4);
        ctx.lineTo(x + 2, y + 12);
        ctx.lineTo(x + 22, y - 18);
        ctx.stroke();
      } else if (type === 'speed') {
        ctx.strokeStyle = '#5ff0ff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.45;
        for (let i = 0; i < 3; i++) {
          const yy = y - 16 + i * 16;
          ctx.beginPath();
          ctx.moveTo(x - 18, yy);
          ctx.lineTo(x + 6, yy);
          ctx.lineTo(x + 1, yy - 6);
          ctx.moveTo(x + 6, yy);
          ctx.lineTo(x + 1, yy + 6);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    // boost runes
    for (const [key, type] of game.boostCells) {
      const [c, r] = key.split(',').map(Number);
      if (game.pathCells.has(key)) continue;
      const x = (c + 0.5) * C.CELL, y = (r + 0.5) * C.CELL;
      const col = type === 'range' ? '#ffcf6a' : '#b48cff';
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.12 * Math.sin(t * 2 + c * 1.3 + r);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      hexPath(ctx, x, y, 27);
      ctx.stroke();
      ctx.globalAlpha *= 0.6;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 8, y); ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPath(game, ctx, t) {
    const ch = game.chapter;
    game.pathMeta.forEach((meta) => {
      const pts = meta.pts;
      // outer glow
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      poly(ctx, pts);
      ctx.strokeStyle = ch.color + '22';
      ctx.lineWidth = 74;
      ctx.shadowColor = ch.color;
      ctx.shadowBlur = 24;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(3,7,13,0.62)';
      ctx.lineWidth = 58;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(28,42,60,0.55)';
      ctx.lineWidth = 49;
      ctx.stroke();
      ctx.strokeStyle = ch.color + '30';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // dashed energy centerline
      ctx.setLineDash([10, 16]);
      ctx.lineDashOffset = -t * 34;
      ctx.strokeStyle = ch.color + '99';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      // chevrons
      for (let d = 42; d < meta.total - 20; d += 96) {
        const p = game.samplePath(game.pathMeta.indexOf(meta), d);
        const a = p.a;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(a);
        ctx.globalAlpha = 0.22 + 0.06 * Math.sin(t * 3 - d * 0.05);
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-7, -9); ctx.lineTo(4, 0); ctx.lineTo(-7, 9);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    });
  }

  function drawLinks(game, ctx, t) {
    const seen = new Set();
    for (const tw of game.towers) {
      if (!tw.links) continue;
      for (const l of tw.links) {
        if (!l.x) continue;
        const key = Math.min(tw.x, l.x).toFixed(1) + ':' + Math.min(tw.y, l.y).toFixed(1) + ':' + Math.max(tw.x, l.x).toFixed(1) + ':' + Math.max(tw.y, l.y).toFixed(1) + ':' + l.kind;
        if (seen.has(key)) continue;
        seen.add(key);
        const res = AB.RESONANCE[l.kind];
        const col = res ? res.color : (l.kind === 'relay' ? '#ffcf6a' : '#8fe6ff');
        const pulse = 0.35 + 0.25 * Math.sin(t * 4 + tw.x * 0.02);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = col;
        ctx.globalAlpha = pulse * 0.55;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 7]);
        ctx.lineDashOffset = -t * 22;
        ctx.beginPath();
        ctx.moveTo(tw.x, tw.y - 14);
        ctx.lineTo(l.x, l.y - 14);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = pulse * 0.8;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(l.x, l.y - 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (game.hasSuperconduct) {
      // subtle board hint: none (kept for future)
    }
  }

  function drawPads(game, ctx, t) {
    const def = AB.TOWER_MAP[game.buildType];
    if (!def) return;
    const hoverPad = game.hover ? game.padAt(game.hover.x, game.hover.y) : null;
    for (const p of game.pads) {
      if (game.towers.some(tw => tw.c === p.c && tw.r === p.r)) continue;
      const hovered = hoverPad && hoverPad.key === p.key;
      ctx.save();
      ctx.globalAlpha = hovered ? 0.95 : 0.42 + 0.1 * Math.sin(t * 3 + p.c + p.r);
      ctx.strokeStyle = hovered ? def.color : '#9fe6ff';
      ctx.lineWidth = hovered ? 2.4 : 1.2;
      hexPath(ctx, p.x, p.y, 28);
      ctx.stroke();
      if (hovered) {
        ctx.fillStyle = def.color + '33';
        ctx.fill();
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, def.stats.range, 0, Math.PI * 2);
        ctx.strokeStyle = def.color;
        ctx.setLineDash([6, 8]);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = def.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawRange(game, ctx, t) {
    const tw = game.selected;
    if (!tw) return;
    const s = tw.stats;
    if (!s) return;
    const range = s.range * (game.sandstormUntil > game.time ? 0.75 : 1);
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = tw.def.color;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -t * 12;
    ctx.beginPath();
    ctx.arc(tw.x, tw.y, range, 0, Math.PI * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(tw.x, tw.y, range * 0.4, tw.x, tw.y, range);
    g.addColorStop(0, tw.def.color + '00');
    g.addColorStop(1, tw.def.color + '14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(tw.x, tw.y, range, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBase(game, ctx, t) {
    const b = game.base;
    const low = game.lives <= 5;
    const pulse = 0.8 + 0.2 * Math.sin(t * 2.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 * pulse;
    A.sprite(ctx, 'vfx', 3, 3, b.x, b.y - 20, 170, 170, { blend: 'lighter' });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.55;
    ellipse(ctx, b.x, b.y + 26, 52, 17, 'rgba(0,0,0,0.55)');
    ctx.restore();
    ctx.save();
    if (game.coreFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4;
    }
    A.sprite(ctx, 'units', 4, 0, b.x, b.y + Math.sin(t * 1.6) * 3, 122, 122, {});
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = low ? '#ff5f6d' : '#6fe6ff';
    ctx.globalAlpha = 0.4 + 0.2 * pulse;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y + 8, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPortal(game, ctx, t) {
    const paths = game.paths;
    paths.forEach((pts, i) => {
      const p = pts[0];
      const rot = t * 0.4 + i;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35;
      A.sprite(ctx, 'vfx', 2, 1, p.x, p.y, 90 + Math.sin(t * 2 + i) * 8, 90, { rot: -t * 0.3, blend: 'lighter' });
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.85;
      A.sprite(ctx, 'bosses', 2, 1, p.x, p.y, 112, 112, { rot: rot * 0.15 });
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#b48cff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22 + Math.sin(t * 3 + i) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawTower(game, ctx, tw, t) {
    const def = tw.def;
    const s = tw.stats;
    const disabled = tw.disabledUntil > game.time;
    const isSel = game.selected === tw;
    ctx.save();
    // shadow
    ellipse(ctx, tw.x, tw.y + 24, 36, 12, 'rgba(0,0,0,0.5)');
    // base ring
    const ringCol = disabled ? '#7c8a9a' : def.color;
    ctx.globalAlpha = isSel ? 0.9 : 0.45;
    ctx.strokeStyle = ringCol;
    ctx.lineWidth = isSel ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.arc(tw.x, tw.y + 18, 33, 0, Math.PI * 2);
    ctx.stroke();
    if (isSel) {
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t * 4);
      ctx.fillStyle = def.color + '22';
      ctx.beginPath();
      ctx.arc(tw.x, tw.y + 18, 33, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // sprite
    const spr = tw.branchKey ? (tw.branchKey === 'A' ? def.branchA.sprite : def.branchB.sprite) : def.sprite;
    const scale = 1 + Math.max(0, tw.flash) * 0.6;
    ctx.save();
    if (disabled) ctx.globalAlpha = 0.55;
    if (tw.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + tw.flash * 2;
    }
    A.sprite(ctx, 'units', spr[0], spr[1], tw.x, tw.y + (tw.flash > 0 ? tw.flash * 10 : 0), C.CELL * 1.12 * scale, C.CELL * 1.12 * scale, {});
    ctx.restore();

    // level pips
    const maxLv = tw.branchKey ? 4 : 3;
    const lv = tw.branchKey ? 4 : tw.level;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const on = i < tw.level;
      ctx.beginPath();
      ctx.arc(tw.x - 10 + i * 10, tw.y + 27, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = on ? def.color : 'rgba(255,255,255,0.15)';
      ctx.fill();
    }
    if (tw.branchKey) {
      ctx.globalAlpha = 0.8;
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(tw.x + 18, tw.y + 27, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // disabled sparks
    if (disabled) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#ffb070';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.1;
        ctx.beginPath();
        ctx.moveTo(tw.x + Math.cos(a) * 18, tw.y + Math.sin(a) * 10 - 10);
        ctx.lineTo(tw.x + Math.cos(a + 1) * 26, tw.y + Math.sin(a + 1) * 14 - 6);
        ctx.stroke();
      }
      ctx.restore();
    }
    // muzzle flash
    if (tw.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const mx = tw.x + Math.cos(tw.angle) * 26, my = tw.y - 24 + Math.sin(tw.angle) * 26;
      ctx.globalAlpha = Math.min(1, tw.flash * 12);
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEnemy(game, ctx, en, t) {
    if (en.reached) return;
    const def = en.def;
    const isBoss = en.isBoss;
    const sz = isBoss ? def.size * 1.55 : en.size * 1.9;
    const bob = en.flying ? Math.sin(t * 3 + en.wobble) * 4 - 8 : 0;
    const hidden = en.hidden;
    ctx.save();
    if (hidden) ctx.globalAlpha = 0.25;
    // shadow
    if (!en.flying) ellipse(ctx, en.x, en.y + sz * 0.3, sz * 0.32, sz * 0.11, 'rgba(0,0,0,0.45)');
    else ellipse(ctx, en.x, en.y + 30, sz * 0.2, sz * 0.06, 'rgba(0,0,0,0.22)');

    // boss aura
    if (isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3);
      ctx.strokeStyle = def.color || '#ff5f6d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(en.x, en.y + 18, sz * 0.42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.12;
      A.sprite(ctx, 'vfx', 4, 3, en.x, en.y + 18, sz * 0.95, sz * 0.95, { rot: t * 0.4, blend: 'lighter' });
      ctx.restore();
    }

    // elite aura
    if (en.elite) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = '#ffcf6a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(en.x, en.y + 16, sz * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // sprite
    const atlas = isBoss ? 'bosses' : 'enemies';
    const spr = def.sprite;
    const flip = Math.cos(en.facing) < 0;
    ctx.save();
    if (en.stunUntil > game.time || en.freezeUntil > game.time) ctx.globalAlpha *= 0.9;
    A.sprite(ctx, atlas, spr[0], spr[1], en.x, en.y + bob, sz, sz, { flip });
    if (en.hitFlash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.9, en.hitFlash * 6);
      A.drawTint(ctx, atlas, spr[0], spr[1], en.x, en.y + bob, sz, sz, '#ffffff', Math.min(0.85, en.hitFlash * 5));
    }
    ctx.restore();

    // status
    const st = [];
    if (en.poisonUntil > t) st.push(['#9cff6e', 'poison']);
    if (en.slowUntil > t) st.push(['#8fe6ff', 'slow']);
    if (en.burnUntil > t) st.push(['#ff9a4d', 'burn']);
    if (en.shockUntil > t) st.push(['#d0a6ff', 'shock']);
    if (en.superconductUntil > t) st.push(['#bfefff', 'super']);
    if (en.stunUntil > t) st.push(['#ffe08a', 'stun']);
    if (st.length) {
      ctx.save();
      for (let i = 0; i < Math.min(st.length, 5); i++) {
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = st[i][0];
        ctx.beginPath();
        ctx.arc(en.x - (Math.min(st.length, 5) - 1) * 4 + i * 8, en.y - sz * 0.54, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // shield
    if (en.shield > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 5);
      ctx.strokeStyle = '#8fe6ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(en.x, en.y, sz * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // hp bar
    if (!isBoss && en.hp < en.maxHp && !hidden) {
      const w = U.clamp(sz * 0.62, 24, 54);
      const y = en.y - sz * 0.52;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(en.x - w / 2, y, w, 3.4);
      ctx.fillStyle = en.elite ? '#ffcf6a' : '#ff6b7a';
      ctx.fillRect(en.x - w / 2, y, w * U.clamp(en.hp / en.maxHp, 0, 1), 3.4);
      if (en.shield > 0) {
        ctx.fillStyle = '#8fe6ff';
        ctx.fillRect(en.x - w / 2, y - 2, w * U.clamp(en.shield / Math.max(1, en.maxShield), 0, 1), 1.6);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHero(game, ctx, h, t) {
    const def = game.heroDef;
    const bob = Math.sin(t * 2) * 2;
    ctx.save();
    ellipse(ctx, h.x, h.y + 42, 34, 11, 'rgba(0,0,0,0.5)');
    // aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 + 0.06 * Math.sin(t * 3);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(h.x, h.y + 20, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // hero sprite
    if (h.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      A.sprite(ctx, 'units', def.atlas[0], def.atlas[1], h.x, h.y + bob, 126, 126, {});
      ctx.restore();
    }
    A.sprite(ctx, 'units', def.atlas[0], def.atlas[1], h.x, h.y + bob, 126, 126, {});
    // shield dome
    if (h.invulnUntil > t) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45 + 0.15 * Math.sin(t * 5);
      A.sprite(ctx, 'vfx', 1, 2, h.x, h.y + 6, 150, 150, { blend: 'lighter' });
      ctx.restore();
    }
    // dir ring
    ctx.save();
    ctx.strokeStyle = def.color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y + 34, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // hp bar
    const w = 54;
    const y = h.y - 66;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(h.x - w / 2, y, w, 4);
    ctx.fillStyle = def.color;
    ctx.fillRect(h.x - w / 2, y, w * U.clamp(h.hp / h.maxHp, 0, 1), 4);
    ctx.restore();
    ctx.restore();
  }

  function drawProjectiles(game, ctx, t) {
    for (const p of game.projectiles) {
      const pr = U.clamp(p.t, 0, 1);
      const x = U.lerp(p.x0, p.tx, pr);
      const y = U.lerp(p.y0, p.ty, pr) - (p.arc ? Math.sin(pr * Math.PI) * p.arc : 0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.9;
      if (p.kind === 'mortar' || p.kind === 'hellfire') {
        A.sprite(ctx, 'vfx', 1, 0, x, y, 34, 34, { rot: Math.atan2(p.ty - p.y0, p.tx - p.x0) + Math.PI / 2, blend: 'lighter' });
      } else if (p.kind === 'shockwave') {
        ctx.fillStyle = '#ffcf9a';
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'frost' || p.kind === 'icespike' || p.kind === 'absolutezero') {
        A.sprite(ctx, 'vfx', 2, 0, x, y, 30, 30, { rot: Math.atan2(p.ty - p.y0, p.tx - p.x0) + Math.PI / 2, blend: 'lighter' });
      } else {
        A.sprite(ctx, 'vfx', 4, 0, x, y, 26, 26, { blend: 'lighter' });
      }
      ctx.restore();
    }
  }

  function drawPools(game, ctx, t) {
    for (const p of game.pools) {
      const a = Math.min(1, p.life / 0.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 * a;
      if (p.type === 'acid') A.sprite(ctx, 'vfx', 3, 1, p.x, p.y, p.r * 2.6, p.r * 2.6, { blend: 'lighter' });
      else {
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
        g.addColorStop(0, 'rgba(255,150,60,0.55)');
        g.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFx(game, ctx, t) {
    for (const f of game.fx) {
      const pr = 1 - f.life / f.maxLife;
      ctx.save();
      if (f.kind === 'beam') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, f.life / f.maxLife) * 0.95;
        ctx.strokeStyle = f.color;
        ctx.lineCap = 'round';
        if (f.style === 'lightning') {
          const segs = 6;
          const dx = (f.x2 - f.x1) / segs, dy = (f.y2 - f.y1) / segs;
          for (let layer = 0; layer < 2; layer++) {
            ctx.beginPath();
            ctx.moveTo(f.x1, f.y1);
            for (let i = 1; i <= segs; i++) {
              const jx = i < segs ? U.rand(-9, 9) : 0;
              const jy = i < segs ? U.rand(-9, 9) : 0;
              ctx.lineTo(f.x1 + dx * i + jx, f.y1 + dy * i + jy);
            }
            ctx.lineWidth = layer ? 1.4 : f.width + 4;
            ctx.globalAlpha = layer ? 0.95 : 0.3;
            ctx.stroke();
          }
        } else {
          ctx.shadowColor = f.color;
          ctx.shadowBlur = 12;
          ctx.lineWidth = f.width + 4;
          ctx.globalAlpha *= 0.25;
          ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
          ctx.globalAlpha = Math.min(1, f.life / f.maxLife);
          ctx.lineWidth = f.width;
          ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
        }
      } else if (f.kind === 'ring') {
        ctx.globalCompositeOperation = 'lighter';
        const r = U.lerp(f.r0, f.r1, U.easeOutCubic(Math.min(1, pr * 1.6)));
        ctx.globalAlpha = Math.max(0, 1 - pr) * 0.85;
        ctx.strokeStyle = f.color;
        ctx.lineWidth = f.width;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.stroke();
        if (f.fill) {
          ctx.globalAlpha *= 0.25;
          ctx.fillStyle = f.color;
          ctx.fill();
        }
      } else if (f.kind === 'explosion') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - pr) * 0.9;
        A.sprite(ctx, 'vfx', 0, 1, f.x, f.y, f.r * 2.6, f.r * 2.6, { blend: 'lighter' });
      } else if (f.kind === 'frostNova') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - pr) * 0.9;
        A.sprite(ctx, 'vfx', 1, 1, f.x, f.y, f.r * 2.7, f.r * 2.7, { rot: pr * 0.4, blend: 'lighter' });
      } else if (f.kind === 'poisonSplash') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - pr) * 0.8;
        A.sprite(ctx, 'vfx', 3, 1, f.x, f.y, f.r * 2.4, f.r * 2.4, { blend: 'lighter' });
      } else if (f.kind === 'rain') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.22 + 0.1 * Math.sin(t * 4);
        A.sprite(ctx, 'vfx', 4, 2, f.x, f.y, f.r * 2.7, f.r * 2.9, { blend: 'lighter' });
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#ff9a4d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const rx = f.x + U.rand(-f.r, f.r);
          const ry = f.y + U.rand(-f.r, f.r);
          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.moveTo(rx, ry - 30);
          ctx.lineTo(rx - 4, ry);
          ctx.stroke();
        }
      } else if (f.kind === 'slash') {
        if (pr < 0.15) continue;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - pr) * 0.95;
        A.sprite(ctx, 'vfx', 3, 2, f.x + U.rand(-6, 6), f.y - 20, 110, 110, { rot: -0.7 + (f.seed || 0) * 0.3, blend: 'lighter' });
      } else if (f.kind === 'shockwave') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - pr);
        ctx.strokeStyle = '#ffd2a1';
        ctx.lineWidth = 5 * (1 - pr);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * U.easeOutCubic(pr), 0, Math.PI * 2);
        ctx.stroke();
      } else if (f.kind === 'time') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.2 * (1 - pr);
        A.sprite(ctx, 'vfx', 2, 2, C.W / 2, C.H / 2, C.W * 1.4, C.W * 1.4, { rot: t * 0.3, blend: 'lighter' });
      } else if (f.kind === 'sandstorm') {
        // handled screen-space
      }
      ctx.restore();
    }
  }

  function drawParticles(game, ctx) {
    ctx.save();
    for (const p of game.particles) {
      const a = U.clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      if (p.glow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + a * 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawTexts(game, ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of game.texts) {
      const a = U.clamp(t.life / t.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `800 ${t.size}px -apple-system,"PingFang SC","Microsoft YaHei",sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      if (t.crit) {
        ctx.globalAlpha = a * 0.5;
        ctx.font = `700 ${t.size * 0.55}px -apple-system,sans-serif`;
        ctx.fillText('CRIT', t.x, t.y - t.size * 0.8);
      }
    }
    ctx.restore();
  }

  function drawSandstorm(ctx, t, W, H) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#ffb070';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,180,120,0.18)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 40; i++) {
      const y = ((i * 47 + t * 180) % (H + 60)) - 30;
      const x = ((i * 113 + t * 420) % (W + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46, y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTimeStop(ctx, t, W, H) {
    ctx.save();
    ctx.fillStyle = 'rgba(80,200,255,0.05)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18;
    const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(143,230,255,0.4)');
    g.addColorStop(1, 'rgba(143,230,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function drawAim(ctx, game, t) {
    if (!game.hover) return;
    const { x, y } = game.hover;
    const r = 138;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 4);
    ctx.strokeStyle = '#ff9a4d';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  AB.Render = R;
})(window.AB);
