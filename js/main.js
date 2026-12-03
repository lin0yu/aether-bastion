/* 星穹防线 — bootstrap / loop / input */
(function (AB) {
  const U = AB.U, C = AB.CFG;

  const App = {
    canvas: null, ctx: null, view: { W: 0, H: 0, scale: 1, ox: 0, oy: 0, dpr: 1, mx: 0, my: 0 },
    game: null, menuTheme: 'void', lastRun: null,
    booted: false, uiAcc: 0, lastTime: 0, fps: 0,
    pointer: { down: false, id: null, sx: 0, sy: 0, moved: false, world: null },
  };

  App.init = async function () {
    AB.Save.load();
    App.canvas = document.getElementById('cv');
    App.ctx = App.canvas.getContext('2d', { alpha: false });
    AB.Render.initMenu();
    AB.Audio.setSound(AB.Save.setting('sound'));
    AB.Audio.setMusic(AB.Save.setting('music'));
    App.bindInput();
    App.resize();
    window.addEventListener('resize', () => App.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => App.resize(), 120));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (App.game && !App.game.paused) AB.UI.openPause();
        if (AB.Audio.ctx && AB.Audio.ctx.state === 'running') AB.Audio.ctx.suspend();
      } else {
        if (AB.Audio.ctx) AB.Audio.ctx.resume();
      }
    });

    const bootText = document.querySelector('.boot-text');
    await AB.Assets.load((p, name) => {
      if (bootText) bootText.textContent = `正在接入星穹核心 ${Math.round(p * 100)}%`;
    });
    AB.UI.init(App);
    App.resize();
    App.bindMenuHero();
    App.lastTime = performance.now();
    requestAnimationFrame(App.loop);
    setTimeout(() => {
      const boot = document.getElementById('boot');
      if (boot) { boot.classList.add('done'); setTimeout(() => boot.remove(), 800); }
    }, 250);
    App.booted = true;
    if (AB.Assets.failed.length) {
      setTimeout(() => AB.UI.toast('部分素材加载失败，已启用降级渲染', 'red'), 1000);
    }
    App.handleDeepLink();
  };

  App.handleDeepLink = function () {
    try {
      const q = new URLSearchParams(location.search);
      if (q.get('endless') === '1') { AB.UI.startEndless(); return; }
      if (q.get('daily') === '1') { AB.UI.startDaily(); return; }
      const lv = parseInt(q.get('level') || '', 10);
      if (lv >= 1 && lv <= 30 && AB.Save.isUnlocked(lv)) {
        setTimeout(() => App.startLevel(lv, 'campaign'), 300);
      }
    } catch (e) { }
  };

  App.bindMenuHero = function () { };

  App.resize = function () {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    App.canvas.width = Math.round(W * dpr);
    App.canvas.height = Math.round(H * dpr);
    App.canvas.style.width = W + 'px';
    App.canvas.style.height = H + 'px';
    const wide = W >= 980 && W / H >= 1.15 && H >= 560;
    document.body.classList.toggle('wide', wide);
    document.body.classList.toggle('landscape-phone', H < 540 && W > H);
    const safeT = 0;
    let availW, availH, offX = 0, offY = 0;
    if (wide) {
      const rail = 404;
      availW = W - rail - 24;
      availH = H - 88 - safeT;
      const s = Math.min(availW / C.W, availH / C.H);
      offX = 12 + (availW - C.W * s) / 2;
      offY = 44 + safeT + (availH - C.H * s) / 2;
      App.view = { W, H, scale: s, ox: offX, oy: offY, dpr, mx: 0, my: 0 };
    } else {
      const hud = document.getElementById('hud-top');
      const wp = document.getElementById('wave-panel');
      let top = 58 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0);
      let bottom = H - 196;
      if (hud && hud.offsetParent !== null) top = hud.getBoundingClientRect().bottom + 6;
      if (wp && wp.offsetParent !== null) bottom = wp.getBoundingClientRect().top - 6;
      availH = Math.max(120, bottom - top);
      availW = W - 16;
      const s = Math.min(availW / C.W, availH / C.H);
      offX = (W - C.W * s) / 2;
      offY = top + Math.max(0, (availH - C.H * s) / 2);
      App.view = { W, H, scale: s, ox: offX, oy: offY, dpr, mx: 0, my: 0 };
    }
    if (App.game) {
      // keep pointer hover valid
      App.game.hover = null;
    }
  };

  App.loop = function (now) {
    const raw = Math.min(0.06, Math.max(0, (now - App.lastTime) / 1000));
    App.lastTime = now;
    App.fps = App.fps * 0.95 + (1 / Math.max(0.001, raw)) * 0.05;

    const ctx = App.ctx;
    ctx.setTransform(App.view.dpr, 0, 0, App.view.dpr, 0, 0);
    if (App.game) {
      App.game.update(raw);
      App.uiAcc += raw;
      if (App.uiAcc > 0.06) { App.uiAcc = 0; AB.UI.sync(App.game); }
      AB.Render.drawGame(App.game, ctx, App.view);
    } else {
      AB.Render.drawMenu(ctx, App.view, App.menuTheme, raw);
    }
    requestAnimationFrame(App.loop);
  };

  /* ---------------- flow ---------------- */
  App.startLevel = function (levelId, mode, mods, seed) {
    mode = mode || 'campaign';
    if (mode === 'campaign' && !AB.Save.isUnlocked(levelId)) return;
    App.lastRun = { levelId, mode, mods, seed };
    const game = new AB.Game({
      levelId, mode, mods, seed,
      onEvent: (t, d) => AB.UI.onEvent(t, d),
    });
    App.game = game;
    AB.UI.enterGame(game);
    App.resize();
    setTimeout(() => App.resize(), 60);
    AB.Audio.resume();
    AB.Audio.stopMusic();
    AB.Audio.startMusic(game.chapter.theme);
    AB.Audio.setSound(AB.Save.setting('sound'));
    AB.Audio.setMusic(AB.Save.setting('music'));
  };

  App.restart = function () {
    if (!App.lastRun) return;
    const r = App.lastRun;
    AB.UI.hideResult();
    AB.UI.hidePanel();
    App.startLevel(r.levelId, r.mode, r.mods, (Date.now() ^ 0x51ed) >>> 0);
  };

  App.next = function () {
    const r = AB.UI.result;
    if (!r) return;
    if (r.mode !== 'campaign' || r.levelId >= 30) { App.quit(); return; }
    const nid = r.levelId + 1;
    if (!AB.Save.isUnlocked(nid)) { App.quit(); return; }
    AB.UI.hideResult();
    AB.UI.hidePanel();
    App.startLevel(nid, 'campaign');
  };

  App.quit = function () {
    const wasMode = App.game ? App.game.mode : 'campaign';
    App.game = null;
    AB.UI.setGame(null);
    AB.UI.hideResult();
    AB.UI.hidePanel();
    AB.Audio.stopMusic();
    if (wasMode === 'campaign') {
      AB.UI.showScreen('levels');
      // refresh current chapter to progress
      AB.UI.chapter = U.clamp(Math.floor((AB.Save.maxCleared()) / 6), 0, 4);
      AB.UI.renderLevels();
      App.setMenuTheme(AB.CHAPTERS[AB.UI.chapter].theme, true);
    } else {
      AB.UI.showScreen('title');
      App.setMenuTheme('void', true);
    }
    App.resize();
  };

  App.setMenuTheme = function (theme, force) {
    if (force || App.menuTheme !== theme) {
      App.menuTheme = theme;
      if (!App.game) {
        AB.Audio.stopMusic();
        if (AB.Save.setting('music')) AB.Audio.startMusic(theme);
      }
    }
  };

  /* ---------------- input ---------------- */
  App.toWorld = function (cx, cy) {
    const v = App.view;
    return { x: (cx - v.ox) / v.scale, y: (cy - v.oy) / v.scale };
  };

  App.inBoard = function (p) {
    return p.x >= 0 && p.x <= C.W && p.y >= 0 && p.y <= C.H;
  };

  App.bindInput = function () {
    const cv = App.canvas;
    const block = () => {
      // first gesture unlocks audio
      if (!AB.Audio.ready) {
        AB.Audio.init();
        AB.Audio.setSound(AB.Save.setting('sound'));
        AB.Audio.setMusic(AB.Save.setting('music'));
      }
      AB.Audio.resume();
      if (!App.game && AB.Save.setting('music') && !AB.Audio.musicTimer) {
        AB.Audio.startMusic(App.menuTheme);
      }
    };
    window.addEventListener('pointerdown', block, { capture: true });

    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      if (!App.game) return;
      if (AB.UI.game && AB.UI.game.paused) return;
      const p = App.toWorld(e.clientX, e.clientY);
      App.pointer.down = true; App.pointer.id = e.pointerId;
      App.pointer.sx = e.clientX; App.pointer.sy = e.clientY;
      App.pointer.moved = false;
      if (App.inBoard(p)) {
        const captured = App.game.pointerDown(p.x, p.y);
        if (captured) {
          try { cv.setPointerCapture(e.pointerId); } catch (err) { }
        }
      }
      e.preventDefault();
    });
    cv.addEventListener('pointermove', e => {
      if (!App.game) return;
      const p = App.toWorld(e.clientX, e.clientY);
      App.view.mx = (e.clientX / App.view.W - 0.5) * 2;
      App.view.my = (e.clientY / App.view.H - 0.5) * 2;
      if (App.inBoard(p)) App.game.hover = { x: p.x, y: p.y };
      else App.game.hover = null;
      if (App.pointer.down) {
        if (Math.hypot(e.clientX - App.pointer.sx, e.clientY - App.pointer.sy) > 9) App.pointer.moved = true;
        App.game.pointerMove(p.x, p.y);
      }
    });
    const up = e => {
      if (!App.game || !App.pointer.down) return;
      const p = App.toWorld(e.clientX, e.clientY);
      const wasDragging = App.game.draggingHero;
      App.game.pointerUp(p.x, p.y);
      App.pointer.down = false;
      if (!wasDragging && !App.pointer.moved && App.inBoard(p)) {
        App.game.tap(p.x, p.y);
      }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', e => {
      if (App.game) { App.game.draggingHero = false; App.game.dragTarget = null; }
      App.pointer.down = false;
    });
    cv.addEventListener('pointerleave', () => {
      if (App.game) App.game.hover = null;
    });

    window.addEventListener('keydown', e => {
      if (!App.game) {
        if (e.key === 'Escape') {
          const levels = document.getElementById('scr-levels');
          if (levels && levels.classList.contains('active')) AB.UI.showScreen('title');
          else {
            const tech = document.getElementById('scr-tech');
            if (tech && tech.classList.contains('active')) AB.UI.showScreen('title');
          }
        }
        return;
      }
      const g = App.game;
      if (e.key === 'Escape') {
        if (g.ultAiming) { g.ultAiming = false; return; }
        if (AB.UI.game && AB.UI.game.paused) AB.UI.closePause();
        else AB.UI.openPause();
      } else if (e.key === ' ') {
        e.preventDefault();
        if (g.waveActive) { g.speed = g.speed === 1 ? 2 : 1; }
        else g.startWave(true);
      } else if (e.key === 'q' || e.key === 'Q') {
        AB.UI.useUlt();
      } else if (/^[1-6]$/.test(e.key)) {
        const t = AB.TOWERS[+e.key - 1];
        if (t) g.selectBuild(t.id);
      }
    });

    // prevent pinch / double tap zoom
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  };

  /* ---------------- boot ---------------- */
  window.addEventListener('load', () => {
    if (window.AB && AB.UI) App.init();
  });

  AB.App = App;
})(window.AB);
