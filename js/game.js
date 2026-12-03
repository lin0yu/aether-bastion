/* 星穹防线 — 战斗模拟 */
(function (AB) {
  const U = AB.U, C = AB.CFG;
  const EPS = 1e-6;
  const cn = n => U.fmtNum(n);

  class Game {
    constructor(opts) {
      this.opts = opts || {};
      this.mode = this.opts.mode || 'campaign';
      this.levelId = this.opts.levelId || 1;
      this.level = this.mode === 'endless' ? AB.ENDLESS_LEVEL : (AB.LEVEL_MAP[this.levelId] || AB.LEVELS[0]);
      this.chapter = AB.CHAPTERS[this.level.ch] || AB.CHAPTERS[0];
      this.seed = (this.opts.seed != null ? this.opts.seed : (Date.now() ^ (this.levelId * 7919))) >>> 0;
      this.rng = U.mulberry32(this.seed);
      this.dailyMods = this.opts.mods || [];
      this.handler = this.opts.onEvent || null;
      this.onFinish = this.opts.onFinish || null;

      this.time = 0;
      this.realTime = 0;
      this.speed = 1;
      this.paused = false;
      this.timeScale = 1;
      this.phase = 'prep'; // prep | wave | won | lost
      this.slowmo = 0;
      this.shake = 0;
      this.flash = 0;
      this.coreFlash = 0;

      this.towers = [];
      this.enemies = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.fx = [];
      this.pools = [];

      this.selected = null;
      this.buildType = null;
      this.hover = null;
      this.ultAiming = false;
      this.draggingHero = false;
      this.uid = 1;

      this.waveIndex = 0;
      this.waveActive = false;
      this.prepTimer = C.WAVE_PREP;
      this.spawnQueue = [];
      this.waveElapsed = 0;
      this.currentWave = null;
      this.boss = null;
      this.bossWarned = false;
      this.endTimer = -1;
      this.result = null;
      this.finished = false;

      this.kills = 0;
      this.coinsEarned = 0;
      this.damageDone = 0;
      this.leaks = 0;

      this.modState = { hpMul: 1, speedMul: 1, armorAdd: 0, crit: 0, costMul: 1, ultCdMul: 1, extraCoins: 0, extraLives: 0 };
      this.applyMods();

      this.lives = this.level.lives + this.modState.extraLives;
      this.maxLives = this.lives;
      this.coins = this.level.start + this.chapter.id * 60 + this.modState.extraCoins;

      this.tech = {};
      AB.TECH.forEach(t => this.tech[t.id] = AB.Save.techLevel(t.id));
      this.coins += this.tech.command * 15;
      this.techDmgMul = {};
      ['physical', 'fire', 'ice', 'lightning', 'poison', 'arcane'].forEach(k => {
        this.techDmgMul[k] = 1 + 0.05 * (this.tech[k] || 0);
      });
      this.techSlow = 0.02 * (this.tech.ice || 0);
      this.heroDmgMul = 1 + 0.05 * (this.tech.command || 0);
      this.ultCdMul = (1 - 0.04 * (this.tech.command || 0)) * this.modState.ultCdMul;

      this.buildPaths();
      this.buildBoard();
      this.waves = AB.Gen.waves(this.level, this.mode, this.seed);
      this.spawnHero();
      this.hints = {};
      this.emitHint(this.level.tip);
    }

    /* ---------------- setup ---------------- */
    applyMods() {
      this.dailyMods.forEach(m => {
        if (m.hp) this.modState.hpMul *= m.hp;
        if (m.speed) this.modState.speedMul *= m.speed;
        if (m.armor) this.modState.armorAdd += m.armor;
        if (m.coins) this.modState.extraCoins += m.coins;
        if (m.lives) this.modState.extraLives += m.lives;
        if (m.crit) this.modState.crit += m.crit;
        if (m.cost) this.modState.costMul *= m.cost;
        if (m.ultCd) this.modState.ultCdMul *= m.ultCd;
      });
    }

    cellCenter(c, r) { return { x: (c + 0.5) * C.CELL, y: (r + 0.5) * C.CELL }; }

    buildPaths() {
      this.paths = this.level.paths.map(pts => pts.map(([c, r]) => ({ x: (c + 0.5) * C.CELL, y: (r + 0.5) * C.CELL })));
      this.pathMeta = this.paths.map(pts => {
        const segs = [];
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const len = U.dist(a.x, a.y, b.x, b.y);
          segs.push({ a, b, len, start: total });
          total += len;
        }
        return { pts, segs, total };
      });
      this.base = this.paths[0][this.paths[0].length - 1];
      this.spawn = this.paths[0][0];
      const chaikin = (pts, iters) => {
        let cur = pts;
        for (let k = 0; k < iters; k++) {
          const out = [cur[0]];
          for (let i = 0; i < cur.length - 1; i++) {
            const a = cur[i], b = cur[i + 1];
            out.push({ x: a.x * 0.78 + b.x * 0.22, y: a.y * 0.78 + b.y * 0.22 });
            out.push({ x: a.x * 0.22 + b.x * 0.78, y: a.y * 0.22 + b.y * 0.78 });
          }
          out.push(cur[cur.length - 1]);
          cur = out;
        }
        return cur;
      };
      this.airPaths = this.paths.map(p => chaikin(p, 2));
      this.airMeta = this.airPaths.map(pts => {
        const segs = [];
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const len = U.dist(a.x, a.y, b.x, b.y);
          segs.push({ a, b, len, start: total });
          total += len;
        }
        return { pts, segs, total };
      });
    }

    samplePath(pi, d) {
      const meta = this.pathMeta[pi] || this.pathMeta[0];
      d = U.clamp(d, 0, meta.total);
      for (const s of meta.segs) {
        if (d <= s.start + s.len) {
          const t = (d - s.start) / (s.len || 1);
          return { x: U.lerp(s.a.x, s.b.x, t), y: U.lerp(s.a.y, s.b.y, t), a: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) };
        }
      }
      const l = meta.pts[meta.pts.length - 1];
      return { x: l.x, y: l.y, a: 0 };
    }

    sampleAirPath(pi, d) {
      const meta = this.airMeta[pi] || this.airMeta[0];
      d = U.clamp(d, 0, meta.total);
      for (const s of meta.segs) {
        if (d <= s.start + s.len) {
          const t = (d - s.start) / (s.len || 1);
          return { x: U.lerp(s.a.x, s.b.x, t), y: U.lerp(s.a.y, s.b.y, t), a: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) };
        }
      }
      const l = meta.pts[meta.pts.length - 1];
      return { x: l.x, y: l.y, a: 0 };
    }

    distToPath(x, y) {
      let best = 1e9;
      for (const meta of this.pathMeta) {
        for (const s of meta.segs) best = Math.min(best, U.pointSegDist2(x, y, s.a.x, s.a.y, s.b.x, s.b.y));
      }
      return Math.sqrt(best);
    }

    buildBoard() {
      // path cells
      this.pathCells = new Set();
      for (let r = 0; r < C.ROWS; r++) {
        for (let c = 0; c < C.COLS; c++) {
          const { x, y } = this.cellCenter(c, r);
          let d = 1e9;
          for (const meta of this.pathMeta) for (const s of meta.segs) d = Math.min(d, U.pointSegDist2(x, y, s.a.x, s.a.y, s.b.x, s.b.y));
          if (Math.sqrt(d) < C.CELL * 0.58) this.pathCells.add(c + ',' + r);
        }
      }
      // buildable pads
      this.pads = [];
      this.padMap = new Map();
      for (let r = 0; r < C.ROWS; r++) {
        for (let c = 0; c < C.COLS; c++) {
          const key = c + ',' + r;
          if (this.pathCells.has(key)) continue;
          const { x, y } = this.cellCenter(c, r);
          const d = this.distToPath(x, y);
          if (d > C.CELL * 1.72) continue;
          if (Math.hypot(x - this.base.x, y - this.base.y) < C.CELL * 1.0) continue;
          if (this.level.blocked && this.level.blocked.some(([bc, br]) => bc === c && br === r)) continue;
          const pad = { c, r, x, y, key };
          this.pads.push(pad);
          this.padMap.set(key, pad);
        }
      }
      // hazard cells from path fractions
      this.hazardCells = new Map();
      if (this.level.hazard) {
        const h = this.level.hazard;
        this.paths.forEach((pts, pi) => {
          const meta = this.pathMeta[pi];
          (h.at || []).forEach(f => {
            const p = this.samplePath(pi, meta.total * f);
            const c = Math.floor(p.x / C.CELL), r = Math.floor(p.y / C.CELL);
            this.hazardCells.set(c + ',' + r, h.type);
          });
        });
      }
      // boost cells
      this.boostCells = new Map();
      (this.level.boost || []).forEach(b => {
        (b.cells || []).forEach(([c, r]) => this.boostCells.set(c + ',' + r, b.type));
      });
    }

    /* ---------------- hero ---------------- */
    spawnHero() {
      let id = AB.Save.data.hero;
      if (!AB.Save.heroUnlocked(id)) id = 'raine';
      const def = AB.HERO_MAP[id] || AB.HEROES[0];
      this.heroDef = def;
      this.hero = {
        def, x: this.base.x, y: this.base.y - C.CELL * 1.1,
        hp: def.hp, maxHp: def.hp, dead: false, respawnAt: 0,
        cd: 0, ultCd: 0, target: null, facing: -Math.PI / 2,
        blockSet: new Set(), tauntUntil: 0, invulnUntil: 0,
      };
      this.hero.x = U.clamp(this.hero.x, 40, C.W - 40);
      this.hero.y = U.clamp(this.hero.y, 40, C.H - 40);
    }

    ultCdMax() {
      return this.heroDef.ultCd * this.ultCdMul;
    }

    useUlt(tx, ty) {
      const h = this.hero;
      if (!h || h.dead || h.ultCd > 0 || this.phase === 'won' || this.phase === 'lost') return false;
      const type = this.heroDef.ultType;
      if (type === 'rain') {
        if (tx == null) { this.ultAiming = true; this.emitHint('点击地面选择火雨落点'); return 'aim'; }
      }
      h.ultCd = this.ultCdMax();
      this.ultAiming = false;
      this.emit('ult', { type });
      AB.Audio.sfx('ult');
      this.shake = Math.max(this.shake, 7);
      if (type === 'shield') {
        h.invulnUntil = this.time + 6;
        h.tauntUntil = this.time + 6;
        this.addRing(h.x, h.y, 20, 210, '#7fd0ff', 0.8, 4);
        this.addRing(h.x, h.y, 40, 250, '#ffcf6a', 0.5, 2);
        this.enemies.forEach(e => {
          if (!e.dead && U.dist(e.x, e.y, h.x, h.y) < 220) {
            e.stunUntil = Math.max(e.stunUntil || 0, this.time + 1.6);
            this.addText(e.x, e.y - 30, '眩晕', '#9fe6ff', 12);
            this.hitFx(e, '#9fe6ff');
          }
        });
        this.addBurst(h.x, h.y, 30, '#9fe6ff', 160, 4, 0.7, true);
      } else if (type === 'rain') {
        const x = tx != null ? tx : this.hero.x, y = ty != null ? ty : this.hero.y;
        this.fx.push({ kind: 'rain', x, y, r: 138, life: 5, maxLife: 5, tick: 0, dps: 78, color: '#ff9a4d' });
        this.addRing(x, y, 10, 150, '#ffb070', 0.5, 3);
        this.emit('banner', { title: '苍穹火雨', sub: '炽翼·莉亚', color: '#ff9a4d', small: true });
      } else if (type === 'time') {
        this.enemies.forEach(e => {
          if (e.dead) return;
          this.applySlow(e, 0.7, 6);
          e.vulnUntil = Math.max(e.vulnUntil || 0, this.time + 6);
          e.vulnPct = 0.35;
        });
        this.fx.push({ kind: 'time', life: 1.2, maxLife: 1.2, color: '#8fe6ff' });
        this.emit('banner', { title: '时空凝滞', sub: '全屏减速 70% · 易伤 35%', color: '#8fe6ff', small: true });
      } else if (type === 'slash') {
        let target = null, best = -1;
        this.enemies.forEach(e => { if (!e.dead && !e.hidden && (e.isBoss ? 9999 : e.hp) > best) { best = e.isBoss ? 9999 : e.hp; target = e; } });
        if (!target) target = this.enemies.find(e => !e.dead);
        if (target) {
          for (let i = 0; i < 5; i++) this.fx.push({ kind: 'slash', x: target.x, y: target.y, delay: i * 0.11, life: 0.3, maxLife: 0.3, color: i % 2 ? '#e0a6ff' : '#ff7bd5', seed: i });
          this.fx.push({ kind: 'slashTick', target, hits: 5, interval: 0.11, tick: 0.06, dmg: 130 * this.heroDmgMul, color: '#e0a6ff', life: 1, maxLife: 1 });
          this.emit('banner', { title: '虚空斩', sub: '影刃·凯', color: '#b48cff', small: true });
        }
      }
      return true;
    }

    /* ---------------- economy / building ---------------- */
    price(n) { return Math.round(n * this.modState.costMul); }

    towerCost(typeId) { return this.price(AB.TOWER_MAP[typeId].cost); }

    selectBuild(typeId) {
      if (this.phase === 'won' || this.phase === 'lost') return;
      if (this.buildType === typeId) { this.buildType = null; this.selected = null; return; }
      const cost = this.towerCost(typeId);
      if (this.coins < cost) { AB.Audio.sfx('error'); this.emit('toast', { text: '星能币不足', type: 'red' }); return; }
      this.buildType = typeId;
      this.selected = null;
      this.emit('selectBuild', { typeId });
      AB.Audio.sfx('select');
    }

    padAt(x, y) {
      const c = Math.floor(x / C.CELL), r = Math.floor(y / C.CELL);
      return this.padMap.get(c + ',' + r) || null;
    }

    towerAt(x, y) {
      let best = null, bd = 48 * 48;
      for (const t of this.towers) {
        const d = U.dist2(x, y, t.x, t.y);
        if (d < bd) { bd = d; best = t; }
      }
      return best;
    }

    buildTower(typeId, pad) {
      const def = AB.TOWER_MAP[typeId];
      if (!def || !pad) return false;
      if (this.towers.some(t => t.c === pad.c && t.r === pad.r)) return false;
      const cost = this.towerCost(typeId);
      if (this.coins < cost) { AB.Audio.sfx('error'); this.emit('toast', { text: '星能币不足', type: 'red' }); return false; }
      this.coins -= cost;
      const base = def.stats;
      const t = {
        uid: this.uid++, typeId, def, c: pad.c, r: pad.r, x: pad.x, y: pad.y,
        level: 1, branchKey: null, cd: 0, angle: -Math.PI / 2, invested: cost,
        heat: 0, prismUid: 0, prismStacks: 0, freezeCd: 0, empCd: 0,
        disabledUntil: 0, flash: 0,
        base: Object.assign({}, base),
      };
      this.towers.push(t);
      this.recomputeBuffs();
      this.addRing(t.x, t.y, 10, 96, def.color, 0.4, 3);
      this.addBurst(t.x, t.y, 14, def.color, 110, 3, 0.5, true);
      AB.Audio.sfx('build');
      AB.Audio.haptic(8);
      this.buildType = null;
      this.selected = t;
      this.emit('build', { tower: t });
      if (this.levelId === 1 && !AB.Save.seenTutorial('firstBuild')) {
        AB.Save.markTutorial('firstBuild');
        setTimeout(() => this.emitHint('拖动左下角指挥官到路径上，他可以阻挡敌人并释放大招'), 600);
      }
      return true;
    }

    upgradeTower(t) {
      if (!t || t.branchKey) return false;
      if (t.level >= 3) return false;
      const up = t.def.upgrades[t.level - 1];
      if (!up) return false;
      const cost = this.price(up.cost);
      if (this.coins < cost) { AB.Audio.sfx('error'); return false; }
      this.coins -= cost;
      t.invested += cost;
      t.level++;
      t.base = Object.assign({}, up.stats);
      this.recomputeBuffs();
      this.addRing(t.x, t.y, 12, 70, t.def.color, 0.45, 3);
      this.addBurst(t.x, t.y, 16, t.def.color, 100, 3, 0.5, true);
      AB.Audio.sfx('upgrade');
      this.emit('upgrade', { tower: t });
      return true;
    }

    branchTower(t, key) {
      if (!t || t.level < 3 || t.branchKey) return false;
      const b = key === 'A' ? t.def.branchA : t.def.branchB;
      if (!b) return false;
      const cost = this.price(b.cost);
      if (this.coins < cost) { AB.Audio.sfx('error'); return false; }
      this.coins -= cost;
      t.invested += cost;
      t.branchKey = key;
      t.kind = b.kind;
      t.branch = b;
      t.base = Object.assign({}, b.stats);
      this.recomputeBuffs();
      this.addRing(t.x, t.y, 16, 130, t.def.color, 0.7, 5);
      this.addBurst(t.x, t.y, 34, t.def.color, 180, 4, 0.9, true);
      AB.Audio.sfx('upgrade');
      this.shake = Math.max(this.shake, 4);
      this.emit('branch', { tower: t });
      return true;
    }

    sellTower(t) {
      if (!t) return;
      const refund = Math.floor(t.invested * C.SELL_RATE);
      this.coins += refund;
      this.towers = this.towers.filter(x => x !== t);
      if (this.selected === t) this.selected = null;
      this.addText(t.x, t.y - 20, '+' + refund, '#ffcf6a', 14);
      this.addBurst(t.x, t.y, 18, '#ffcf6a', 90, 2.6, 0.6, true);
      this.recomputeBuffs();
      AB.Audio.sfx('sell');
      this.emit('sell', { tower: t, refund });
    }

    /* ---------------- buffs / resonance ---------------- */
    recomputeBuffs() {
      this.buffVersion = (this.buffVersion || 0) + 1;
      this.hasSuperconduct = false;
      this.hasDetonate = false;
      this.hasThermal = false;
      const towers = this.towers;
      towers.forEach(t => {
        t._rate = 1; t._range = 1; t._dmg = 1; t._crit = 0;
        t.links = [];
        t.kind = t.branch ? t.branch.kind : t.def.kind;
      });
      const adjacent = (a, b) => Math.abs(a.c - b.c) <= 1 && Math.abs(a.r - b.r) <= 1 && !(a.c === b.c && a.r === b.r);
      for (let i = 0; i < towers.length; i++) {
        for (let j = i + 1; j < towers.length; j++) {
          const a = towers[i], b = towers[j];
          if (!adjacent(a, b)) continue;
          const ka = a.typeId, kb = b.typeId;
          const addLink = (x, y, kind) => {
            x.links.push({ x: y.x, y: y.y, kind });
            y.links.push({ x: x.x, y: x.y, kind });
          };
          if (ka === 'pulse' && kb === 'pulse') {
            a._rate *= 1.18; b._rate *= 1.18; addLink(a, b, 'pulse');
          }
          if ((ka === 'frost' && kb === 'tesla') || (ka === 'tesla' && kb === 'frost')) {
            this.hasSuperconduct = true; addLink(a, b, 'superconduct');
          }
          if ((ka === 'mortar' && kb === 'poison') || (ka === 'poison' && kb === 'mortar')) {
            this.hasDetonate = true; addLink(a, b, 'detonate');
          }
          if ((ka === 'mortar' && kb === 'frost') || (ka === 'frost' && kb === 'mortar')) {
            this.hasThermal = true; addLink(a, b, 'thermal');
          }
          if (ka === 'arcane' && kb !== 'arcane') {
            b._range *= 1.2; b._crit += 0.15; addLink(a, b, 'overload');
          }
          if (kb === 'arcane' && ka !== 'arcane') {
            a._range *= 1.2; a._crit += 0.15; addLink(a, b, 'overload');
          }
          if (ka === 'arcane' && kb === 'arcane') {
            a._range *= 1.15; b._range *= 1.15; addLink(a, b, 'overload');
          }
        }
      }
      // relay support
      towers.forEach(t => {
        if (t.kind !== 'relay') return;
        const b = t.base;
        towers.forEach(o => {
          if (o === t) return;
          if (Math.abs(o.c - t.c) <= 1 && Math.abs(o.r - t.r) <= 1) {
            o._rate *= 1 + (b.supportRate || 0.25);
            o._range *= 1 + (b.supportRange || 0.15);
            t.links.push({ x: o.x, y: o.y, kind: 'relay' });
            o.links.push({ x: t.x, y: t.y, kind: 'relay' });
          }
        });
      });
      // hero aura
      const h = this.hero;
      if (h && !h.dead) {
        towers.forEach(t => {
          const d = U.dist(t.x, t.y, h.x, h.y);
          if (d > C.CELL * 2.35) return;
          const id = this.heroDef.id;
          if (id === 'raine' && t.def.dmgType === 'physical') t._rate *= 1.15;
          if (id === 'lia' && (t.def.dmgType === 'fire' || t.def.dmgType === 'poison')) t._dmg *= 1.2;
          if (id === 'selene' && (t.def.dmgType === 'ice' || t.def.dmgType === 'lightning')) t._range *= 1.2;
          if (id === 'kai') t._crit += 0.18;
        });
      }
      // finalize stats
      towers.forEach(t => {
        const b = t.base;
        const dtype = t.def.dmgType;
        const techMul = this.techDmgMul[dtype] || 1;
        const boost = this.boostCells.get(t.c + ',' + t.r);
        let dmg = b.dmg * t._dmg * techMul;
        let range = b.range * t._range;
        let rate = b.rate / t._rate;
        if (boost === 'damage') dmg *= 1.25;
        if (boost === 'range') range *= 1.2;
        t.stats = Object.assign({}, b, {
          dmg, range, rate, dmgType: dtype,
          crit: (b.crit || 0) + t._crit + this.modState.crit,
          critMul: b.critMul || 2,
          slow: Math.min(0.85, (b.slow || 0) + this.techSlow),
        });
        t.dps = this.estimateDps(t);
        if (this.time > 0 && t.cd > t.stats.rate) t.cd = t.stats.rate;
      });
      this.emit('buff', { game: this });
    }

    estimateDps(t) {
      const s = t.stats;
      let dps = s.dmg / s.rate;
      if (s.crit) dps *= 1 + s.crit * (s.critMul - 1);
      const kind = t.kind;
      if (kind === 'mortar' || kind === 'hellfire' || kind === 'shockwave') dps *= 1.35;
      if (kind === 'frost' || kind === 'icespike' || kind === 'absolutezero') dps *= 1.15;
      if (kind === 'tesla' || kind === 'storm' || kind === 'emp') dps *= 1 + (s.chain - 1) * 0.32;
      if (kind === 'poison' || kind === 'plague' || kind === 'acid') dps += (s.poison || 0) * 1.1;
      if (kind === 'prism') dps *= 1.7;
      if (kind === 'gatling') dps *= 1.7;
      if (kind === 'relay') dps = 0;
      return dps;
    }

    /* ---------------- combat helpers ---------------- */
    enemiesInRange(x, y, range, includeHidden) {
      const out = [];
      for (const e of this.enemies) {
        if (e.dead || e.reached) continue;
        if (e.hidden && !includeHidden) continue;
        if (U.dist(e.x, e.y, x, y) <= range + e.size * 0.35) out.push(e);
      }
      return out;
    }

    findTarget(t) {
      const s = t.stats;
      const effRange = s.range * (this.sandstormUntil > this.time ? 0.75 : 1);
      let list = this.enemiesInRange(t.x, t.y, effRange, false).filter(e => !e.flying || t.def.air);
      if (!list.length) return null;
      const bosses = list.filter(e => e.isBoss);
      if (bosses.length) list = bosses;
      if (t.kind === 'prism' && t.prismUid) {
        const keep = list.find(e => e.uid === t.prismUid);
        if (keep) return keep;
      }
      list.sort((a, b) => b.progress - a.progress);
      return list[0];
    }

    fire(t, target) {
      const s = t.stats;
      const kind = t.kind || 'bullet';
      const crit = Math.random() < (s.crit || 0);
      let dmg = s.dmg * (crit ? (s.critMul || 2) : 1);
      const color = t.def.color;
      t.flash = 0.1;
      t.angle = U.angle(t.x, t.y, target.x, target.y);
      const muzzle = { x: t.x + Math.cos(t.angle) * 20, y: t.y - 20 + Math.sin(t.angle) * 20 };

      const beam = (ex, ey, w, col) => this.addBeam(muzzle.x, muzzle.y, ex, ey, col || color, w || 2.6, 0.1);
      const direct = (e, amount, type, opts) => {
        this.damage(e, amount, type || s.dmgType, Object.assign({ crit, from: t }, opts || {}));
        this.addBurst(e.x, e.y, 4, color, 60, 2, 0.3, true);
      };

      if (kind === 'bullet' || kind === 'gatling') {
        if (kind === 'gatling') {
          t.heat = Math.min(1, t.heat + 0.11);
          direct(target, dmg, s.dmgType);
          beam(target.x, target.y, 1.6);
          this.addBurst(muzzle.x, muzzle.y, 2, color, 40, 1.4, 0.15, true);
          AB.Audio.sfx('shoot');
        } else {
          direct(target, dmg, s.dmgType);
          beam(target.x, target.y, 2.2);
          this.addBurst(target.x, target.y, 3, color, 55, 1.8, 0.25, true);
          AB.Audio.sfx('shoot');
        }
      } else if (kind === 'railgun') {
        direct(target, dmg, s.dmgType);
        this.addBeam(muzzle.x, muzzle.y, target.x, target.y, '#ffe6a8', 5, 0.18);
        this.addBeam(muzzle.x, muzzle.y, target.x, target.y, '#ffffff', 1.6, 0.1);
        this.addBurst(target.x, target.y, crit ? 16 : 8, '#ffe0a0', 140, 2.5, 0.45, true);
        this.shake = Math.max(this.shake, crit ? 4 : 2);
        AB.Audio.sfx('heavy');
      } else if (kind === 'arcane' || kind === 'relay') {
        direct(target, dmg, s.dmgType);
        beam(target.x, target.y, kind === 'relay' ? 2 : 4, '#ffdf8f');
        this.addBurst(target.x, target.y, 2, '#ffdf8f', 40, 1.5, 0.25, true);
        AB.Audio.sfx(kind === 'relay' ? 'shoot' : 'zap');
      } else if (kind === 'prism') {
        if (t.prismUid !== target.uid) { t.prismUid = target.uid; t.prismStacks = 0; }
        t.prismStacks = Math.min(t.prismStacks + 1, 20);
        const mul = 1 + Math.min(s.rampMax || 2.4, t.prismStacks * (s.ramp || 0.1));
        direct(target, dmg * mul, s.dmgType);
        this.addBeam(muzzle.x, muzzle.y, target.x, target.y, '#ffe08a', 3 + t.prismStacks * 0.12, 0.14);
        this.addBurst(target.x, target.y, 3, '#ffe08a', 55, 1.8, 0.3, true);
        AB.Audio.sfx('zap');
      } else if (kind === 'tesla' || kind === 'storm' || kind === 'emp') {
        this.chainLightning(t, target, dmg, s, kind, color);
        AB.Audio.sfx('zap');
      } else if (kind === 'mortar' || kind === 'hellfire' || kind === 'shockwave') {
        this.launchShell(t, target, dmg, s, kind);
        AB.Audio.sfx('heavy');
      } else if (kind === 'frost' || kind === 'icespike' || kind === 'absolutezero') {
        this.launchShard(t, target, dmg, s, kind);
        AB.Audio.sfx('freeze');
      } else if (kind === 'poison' || kind === 'plague' || kind === 'acid') {
        this.launchGlob(t, target, dmg, s, kind);
        AB.Audio.sfx('poison');
      }
    }

    chainLightning(t, first, dmg, s, kind, color) {
      const hit = new Set();
      let cur = first;
      let amount = dmg;
      let px = t.x, py = t.y - 18;
      const max = Math.max(1, s.chain || 3);
      for (let i = 0; i < max; i++) {
        if (!cur) break;
        hit.add(cur.uid);
        this.addBeam(px, py, cur.x, cur.y, color, 3.2 - i * 0.18, 0.13, 'lightning');
        this.damage(cur, amount, s.dmgType, { from: t, shock: s.shock, shockDur: s.shockDur });
        this.addBurst(cur.x, cur.y, 4, color, 80, 2, 0.3, true);
        px = cur.x; py = cur.y;
        amount *= 0.86;
        let next = null, best = (s.chainRange || 120) ** 2;
        for (const e of this.enemies) {
          if (e.dead || e.hidden || hit.has(e.uid)) continue;
          const d = U.dist2(cur.x, cur.y, e.x, e.y);
          if (d < best) { best = d; next = e; }
        }
        cur = next;
      }
      // EMP control effect
      if (kind === 'emp' && t.empCd <= 0) {
        t.empCd = s.empEvery || 4.5;
        const list = this.enemiesInRange(t.x, t.y, s.range + 20, true);
        this.addRing(t.x, t.y, 20, s.range + 30, '#b98cff', 0.6, 5);
        list.forEach(e => {
          e.shield = 0;
          e.empUntil = this.time + (s.empDur || 1.8) + 1;
          e.stunUntil = Math.max(e.stunUntil || 0, this.time + (s.empDur || 1.8));
          this.addText(e.x, e.y - 26, 'EMP', '#c9a6ff', 10);
          this.hitFx(e, '#b98cff');
        });
        AB.Audio.sfx('boom');
      }
    }

    launchShell(t, target, dmg, s, kind) {
      const dist = U.dist(t.x, t.y, target.x, target.y);
      const dur = Math.max(0.25, dist / 560);
      this.projectiles.push({
        kind, x: t.x, y: t.y - 16, x0: t.x, y0: t.y - 16,
        target, tx: target.x, ty: target.y, dur, t: 0,
        dmg, s, def: t.def, color: t.def.color, from: t,
        aoe: s.aoe || 60, arc: 60 + dist * 0.12,
      });
    }

    launchShard(t, target, dmg, s, kind) {
      const dist = U.dist(t.x, t.y, target.x, target.y);
      const dur = Math.max(0.12, dist / 900);
      this.projectiles.push({
        kind, x: t.x, y: t.y - 16, x0: t.x, y0: t.y - 16,
        target, tx: target.x, ty: target.y, dur, t: 0,
        dmg, s, def: t.def, color: t.def.color, from: t, aoe: s.aoe || 60,
      });
    }

    launchGlob(t, target, dmg, s, kind) {
      const dist = U.dist(t.x, t.y, target.x, target.y);
      const dur = Math.max(0.15, dist / 700);
      this.projectiles.push({
        kind, x: t.x, y: t.y - 16, x0: t.x, y0: t.y - 16,
        target, tx: target.x, ty: target.y, dur, t: 0,
        dmg, s, def: t.def, color: t.def.color, from: t, aoe: s.aoe || 0,
      });
    }

    projectileImpact(p) {
      const t = p.from;
      if (p.kind === 'mortar' || p.kind === 'hellfire') {
        const s = p.s;
        const list = this.enemiesInRange(p.tx, p.ty, p.aoe, true).filter(e => !e.flying);
        list.forEach(e => {
          this.damage(e, p.dmg, s.dmgType, { from: t });
          this.addBurst(e.x, e.y, 3, '#ffb070', 70, 2, 0.35, true);
        });
        this.fx.push({ kind: 'explosion', x: p.tx, y: p.ty, r: p.aoe, life: 0.5, maxLife: 0.5, color: '#ff9a4d' });
        if (p.kind === 'hellfire') {
          this.pools.push({ x: p.tx, y: p.ty, r: p.aoe * 0.8, dps: s.burn || 18, life: s.burnDur || 4, maxLife: s.burnDur || 4, type: 'fire', color: '#ff8a4d', from: t });
        }
        this.addBurst(p.tx, p.ty, 16, '#ffb070', 150, 3.4, 0.6, true);
        this.addRing(p.tx, p.ty, 10, p.aoe, '#ff9a4d', 0.4, 3);
        this.shake = Math.max(this.shake, 3.5);
        AB.Audio.sfx('boom');
      } else if (p.kind === 'shockwave') {
        const s = p.s;
        this.enemiesInRange(p.tx, p.ty, p.aoe, true).filter(e => !e.flying).forEach(e => {
          this.damage(e, p.dmg, s.dmgType, { from: t });
          if (!e.isBoss && !(e.def.traits || []).includes('heavy')) {
            e.dist = Math.max(0, e.dist - (s.knock || 20));
            e.x += 6;
          }
          e.stunUntil = Math.max(e.stunUntil || 0, this.time + (s.stun || 0.9));
          this.addText(e.x, e.y - 24, '击退', '#ffd2a1', 10);
        });
        this.addRing(p.tx, p.ty, 12, p.aoe, '#ffd0a0', 0.45, 4);
        this.fx.push({ kind: 'shockwave', x: p.tx, y: p.ty, r: p.aoe, life: 0.45, maxLife: 0.45 });
        this.addBurst(p.tx, p.ty, 20, '#ffcf9a', 180, 3, 0.5, true);
        this.shake = Math.max(this.shake, 6);
        AB.Audio.sfx('boom');
      } else if (p.kind === 'frost' || p.kind === 'icespike' || p.kind === 'absolutezero') {
        const s = p.s;
        const list = this.enemiesInRange(p.tx, p.ty, p.aoe, true);
        list.forEach(e => {
          let d = p.dmg;
          if (p.kind === 'icespike' && (e.slowUntil || 0) > this.time) d *= (s.bonusSlowed || 2.2);
          this.damage(e, d, s.dmgType, { from: t });
          this.applySlow(e, s.slow || 0.4, s.slowDur || 2.2);
        });
        this.fx.push({ kind: 'frostNova', x: p.tx, y: p.ty, r: p.aoe, life: 0.55, maxLife: 0.55, color: '#9fe8ff' });
        this.addBurst(p.tx, p.ty, 14, '#bff4ff', 110, 2.6, 0.5, true);
        AB.Audio.sfx('freeze');
      } else if (p.kind === 'poison' || p.kind === 'plague' || p.kind === 'acid') {
        const s = p.s;
        if (p.aoe) {
          this.enemiesInRange(p.tx, p.ty, p.aoe, true).forEach(e => {
            this.damage(e, p.dmg, s.dmgType, { from: t });
            this.applyPoison(e, s.poison || 10, s.poisonDur || 3, t);
          });
        } else if (p.target && !p.target.dead) {
          this.damage(p.target, p.dmg, s.dmgType, { from: t });
          this.applyPoison(p.target, s.poison || 10, s.poisonDur || 3, t);
          if (p.kind === 'plague') p.target.plague = true;
        }
        if (p.kind === 'acid') {
          this.pools.push({ x: p.tx, y: p.ty, r: s.poolRadius || 62, dpsPct: s.poolDps || 0.03, life: s.poolDur || 4.5, maxLife: s.poolDur || 4.5, type: 'acid', color: '#8bff6a', from: t, tick: 0 });
        }
        this.addBurst(p.tx, p.ty, 10, p.color, 80, 2.4, 0.5, true);
        this.fx.push({ kind: 'poisonSplash', x: p.tx, y: p.ty, r: 34, life: 0.4, maxLife: 0.4, color: '#8bff6a' });
        AB.Audio.sfx('poison');
      }
    }

    /* ---------------- damage ---------------- */
    applySlow(e, pct, dur) {
      if (!e || e.dead) return;
      const resist = e.def.slowRes || 0;
      const p = Math.max(0, pct * (1 - resist));
      if (p > (e.slowPct || 0) || this.time > (e.slowUntil || 0)) {
        e.slowPct = Math.max(p, e.slowUntil > this.time ? (e.slowPct || 0) : 0);
      }
      e.slowUntil = Math.max(e.slowUntil || 0, this.time + dur);
    }

    applyPoison(e, dps, dur, src) {
      if (!e || e.dead) return;
      if ((e.poisonDps || 0) <= dps) {
        e.poisonDps = dps;
        e.poisonUntil = this.time + dur;
        e.poisonSrc = src;
      } else {
        e.poisonUntil = Math.max(e.poisonUntil || 0, this.time + dur * 0.6);
      }
      e.poisonTick = e.poisonTick || 0;
    }

    damage(e, amount, type, opts) {
      if (!e || e.dead || e.reached) return 0;
      const o = opts || {};
      if (e.burrowUntil > this.time) return 0;
      if (e.empUntil > this.time && (e.def.traits || []).includes('heavy')) amount *= 0.7;
      let raw = amount;
      if (e.shockUntil > this.time) raw *= 1 + (e.shockPct || 0.2);
      if (e.vulnUntil > this.time) raw *= 1 + (e.vulnPct || 0.35);
      // resonance: superconduct
      if (this.hasSuperconduct && type === 'lightning' && (e.slowUntil || 0) > this.time) {
        e.superconductUntil = this.time + 4;
      }
      if (this.hasSuperconduct && type === 'ice' && (e.shockUntil || 0) > this.time) {
        e.superconductUntil = this.time + 4;
      }
      const resist = e.res[type] != null ? e.res[type] : 1;
      raw *= resist;
      let armor = e.armor || 0;
      if ((e.superconductUntil || 0) > this.time) armor *= 0.6;
      if (type === 'poison' || type === 'true') armor = 0;
      if (armor > 0) raw *= 1 - Math.min(0.72, armor / (armor + 55));
      raw = Math.max(1, raw);
      // shields
      if (e.shield > 0) {
        const absorbed = Math.min(e.shield, raw);
        e.shield -= absorbed;
        raw -= absorbed;
        e.shieldHit = 0.15;
        if (raw <= 0) {
          this.addText(e.x, e.y - e.size * 0.6, '护盾', '#8fe6ff', 10);
          this.damageDone += amount - raw;
          return amount - raw;
        }
      }
      e.hp -= raw;
      e.lastHit = this.time;
      this.damageDone += raw;
      e.hitFlash = 0.12;
      const col = type === 'poison' ? '#9cff6e' : type === 'ice' ? '#bff4ff' : type === 'fire' ? '#ffb070' : type === 'lightning' ? '#d0a6ff' : type === 'arcane' ? '#ffe08a' : '#ffffff';
      if (this.time - (e.lastText || -9) > 0.08) {
        this.addText(e.x + U.rand(-8, 8), e.y - e.size * 0.55, Math.round(raw).toString(), o.crit ? '#ffd76a' : col, o.crit ? 18 : 12, o.crit);
        e.lastText = this.time;
      }
      // resonance: detonate poison
      if (this.hasDetonate && type === 'fire' && (e.poisonUntil || 0) > this.time && this.time - (e.lastDetonate || -9) > 0.8) {
        e.lastDetonate = this.time;
        const rem = (e.poisonDps || 0) * Math.max(0.5, e.poisonUntil - this.time);
        e.poisonUntil = 0; e.poisonDps = 0;
        if (rem > 0) {
          this.addBurst(e.x, e.y, 20, '#ff9a4d', 130, 3, 0.55, true);
          this.addRing(e.x, e.y, 8, 82, '#ff9a4d', 0.4, 3);
          this.enemiesInRange(e.x, e.y, 82, true).forEach(o2 => {
            this.damage(o2, rem * 0.8, 'true', { from: o.from });
          });
          this.addText(e.x, e.y - 40, '爆燃!', '#ffb070', 15, true);
          AB.Audio.sfx('boom');
        }
      }
      // resonance: thermal
      if (this.hasThermal && (type === 'fire' || type === 'ice')) {
        const last = e.lastElem;
        if (last && last.type !== type && this.time - last.t < 2) {
          const extra = amount * 0.55;
          this.enemiesInRange(e.x, e.y, 70, true).forEach(o2 => this.damage(o2, extra, 'true', { from: o.from, silent: true }));
          this.addBurst(e.x, e.y, 12, '#ffe0c0', 100, 2.4, 0.4, true);
          this.addText(e.x, e.y - 38, '碎裂!', '#ffe0c0', 13, true);
          e.lastElem = null;
        } else {
          e.lastElem = { type, t: this.time };
        }
      }
      if (o.shock) { e.shockUntil = this.time + (o.shockDur || 3); e.shockPct = o.shock; }
      this.hitFx(e, col);
      if (e.hp <= 0) this.killEnemy(e, o.from);
      return raw;
    }

    hitFx(e, color) {
      if (Math.random() < 0.7) this.addBurst(e.x, e.y - e.size * 0.2, 2, color, 50, 1.6, 0.25, true);
    }

    killEnemy(e, src) {
      if (e.dead) return;
      e.dead = true;
      this.kills++;
      const reward = Math.round((e.def.reward || 10) * (e.elite ? 2 : 1) * (e.isBoss ? 1 : 1));
      this.coins += reward;
      this.coinsEarned += reward;
      const yOff = e.isBoss ? 30 : 8;
      this.addText(e.x, e.y - e.size * 0.5, '+' + reward, '#ffcf6a', e.isBoss ? 26 : 13);
      this.addBurst(e.x, e.y, e.isBoss ? 60 : 10, e.def.color || '#ff9a4d', e.isBoss ? 260 : 90, e.isBoss ? 5 : 2.4, e.isBoss ? 1.2 : 0.5, true);
      if (e.isBoss) {
        this.fx.push({ kind: 'explosion', x: e.x, y: e.y, r: 180, life: 1.0, maxLife: 1.0, color: '#ffcf6a' });
        this.addRing(e.x, e.y, 30, 320, '#ffcf6a', 1.0, 6);
        this.shake = Math.max(this.shake, 14);
        this.slowmo = 1.4;
        this.timeScale = 0.22;
        AB.Audio.sfx('bossDie');
        this.emit('banner', { title: 'BOSS 击破', sub: e.def.name, color: '#ffcf6a' });
      } else {
        AB.Audio.sfx('hit');
        if (Math.random() < 0.3) AB.Audio.sfx('coin');
      }
      // abilities on death
      const ab = e.def.ability;
      if (ab === 'sapper') {
        this.fx.push({ kind: 'explosion', x: e.x, y: e.y, r: 80, life: 0.5, maxLife: 0.5, color: '#ff8a4d' });
        this.addRing(e.x, e.y, 10, 90, '#ff8a4d', 0.5, 4);
        this.towers.forEach(t => {
          if (U.dist(t.x, t.y, e.x, e.y) < 120) {
            t.disabledUntil = Math.max(t.disabledUntil, this.time + 3);
            this.addText(t.x, t.y - 34, '瘫痪', '#ff8a8a', 11);
          }
        });
        this.shake = Math.max(this.shake, 4);
        AB.Audio.sfx('boom');
      } else if (ab === 'split' && !e.mini) {
        for (let i = 0; i < 2; i++) {
          const child = this.spawnEnemy('splitter', { pathIdx: e.pathIdx, dist: Math.max(0, e.dist - 12), hpMul: 0.42, mini: true, speedMul: 1.2 });
          if (child) { child.size *= 0.66; child.reward = Math.round(child.reward * 0.4); }
        }
      } else if (ab === 'deathBurn') {
        this.pools.push({ x: e.x, y: e.y, r: 46, dps: 14, life: 3, maxLife: 3, type: 'fire', color: '#ff8a4d' });
      } else if (ab === 'devour') {
        this.enemies.forEach(o => {
          if (o !== e && !o.dead && U.dist(o.x, o.y, e.x, e.y) < 120) {
            o.hp = Math.min(o.maxHp * 1.35, o.hp + o.maxHp * 0.06);
            o.size = Math.min(o.size * 1.04, (o.baseSize || o.size) * 1.5);
            this.addText(o.x, o.y - 30, '吞噬', '#b48cff', 10);
          }
        });
      }
      if (e.plague) this.spreadPoison(e);
      // boss death ends the level
      if (e.isBoss && this.mode === 'campaign' && !e.isClone) {
        this.pendingWin = true;
      }
      // devourers near corpse
      this.enemies.forEach(o => {
        if (o !== e && !o.dead && o.def.ability === 'devour' && U.dist(o.x, o.y, e.x, e.y) < 100) {
          o.hp = Math.min(o.maxHp * 1.3, o.hp + o.maxHp * 0.05);
        }
      });
    }

    spreadPoison(e) {
      const dps = Math.max(e.poisonDps || 12, 12);
      this.enemies.forEach(o => {
        if (o === e || o.dead) return;
        if (U.dist(o.x, o.y, e.x, e.y) < 130) {
          this.applyPoison(o, dps * 0.7, 3.4, this.towers.find(t => t.def.id === 'poison'));
          this.addBurst(o.x, o.y, 3, '#9cff6e', 50, 1.6, 0.3, true);
        }
      });
    }

    addPoisonStack(e, dps, dur) {
      this.applyPoison(e, dps, dur, null);
    }

    /* ---------------- spawn / enemies ---------------- */
    spawnEnemy(typeId, opts) {
      const o = opts || {};
      const isBoss = !!AB.BOSSES[typeId];
      const def = isBoss ? AB.BOSSES[typeId] : AB.ENEMIES[typeId];
      if (!def) return null;
      const pathIdx = o.pathIdx != null ? o.pathIdx % this.paths.length : 0;
      const meta = this.pathMeta[pathIdx];
      const flyingDef = (def.traits || []).includes('flying');
      const moveMeta = flyingDef ? this.airMeta[pathIdx] : meta;
      const wave = this.currentWave || { hpMul: 1, speedMul: 1 };
      let hpMul = wave.hpMul || 1;
      if (isBoss) hpMul = 1 + Math.max(0, (this.levelId - 6)) * 0.012;
      hpMul *= this.modState.hpMul * (o.hpMul || 1);
      const elite = !!o.elite;
      const hp = def.hp * hpMul * (isBoss ? 1 : 1) * (elite ? 1.75 : 1);
      const dist = o.dist != null ? o.dist : 0;
      const p = flyingDef ? this.sampleAirPath(pathIdx, dist) : this.samplePath(pathIdx, dist);
      const speed = def.speed * (wave.speedMul || 1) * this.modState.speedMul * (elite ? 0.95 : 1) * (o.speedMul || 1);
      const e = {
        uid: this.uid++, typeId, def, isBoss, elite,
        hp, maxHp: hp, shield: 0, maxShield: 0,
        armor: def.armor + this.modState.armorAdd,
        speed, baseSpeed: speed,
        pathIdx, dist, total: moveMeta.total,
        x: p.x, y: p.y, facing: p.a, progress: dist / moveMeta.total,
        size: def.size * (elite ? 1.18 : 1) * (def.scale || 1),
        baseSize: def.size * (elite ? 1.18 : 1),
        reward: def.reward, flying: flyingDef,
        res: AB.resFor(def),
        slowUntil: 0, slowPct: 0, stunUntil: 0, freezeUntil: 0,
        poisonUntil: 0, poisonDps: 0, burnUntil: 0, burnDps: 0,
        vulnUntil: 0, vulnPct: 0, shockUntil: 0, shockPct: 0,
        superconductUntil: 0, empUntil: 0, revealedUntil: 0,
        burrowUntil: 0, hidden: false, reached: false, dead: false,
        hitFlash: 0, abil: {}, mini: !!o.mini,
        spawnT: this.time, atkCd: 0,
        wobble: Math.random() * Math.PI * 2,
      };
      if (e.flying) {
        e.dist = 0;
        e.progress = 0;
      }
      if (def.ability === 'shieldRegen') { e.maxShield = Math.round(hp * 0.35); e.shield = e.maxShield; }
      if (def.ability === 'orbShield') { e.shield = Math.round(hp * 0.5); e.maxShield = e.shield; }
      if (def.ability === 'stealth') { e.revealed = false; }
      if (isBoss) {
        e.size = def.size;
        e.maxShield = def.ability === 'dropships' ? 2500 : 0;
        e.shield = e.maxShield;
      }
      this.enemies.push(e);
      if (isBoss) {
        this.emit('boss', { def, enemy: e });
        AB.Audio.sfx('boss');
        this.shake = Math.max(this.shake, 8);
      }
      // spawn puff
      this.addBurst(p.x, p.y, 8, isBoss ? def.color : '#b48cff', 80, 2.4, 0.5, true);
      return e;
    }

    updateEnemy(e, dt) {
      const t = this.time;
      if (e.dead || e.reached) return;
      // status ticking
      if (e.slowUntil < t) e.slowPct = 0;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.shieldHit > 0) e.shieldHit -= dt;

      if (e.poisonUntil > t) {
        e.hp -= e.poisonDps * dt;
        e.poisonAcc = (e.poisonAcc || 0) + e.poisonDps * dt;
        if (e.poisonAcc >= 18) {
          this.addText(e.x, e.y - e.size * 0.5, Math.round(e.poisonAcc).toString(), '#9cff6e', 10);
          e.poisonAcc = 0;
          this.hitFx(e, '#9cff6e');
        }
        if (e.hp <= 0) { this.killEnemy(e, null); return; }
      }
      if (e.burnUntil > t) {
        e.hp -= e.burnDps * dt;
        if (e.hp <= 0) { this.killEnemy(e, null); return; }
      }
      // hazard cells
      const cellKey = Math.floor(e.x / C.CELL) + ',' + Math.floor(e.y / C.CELL);
      const hz = !e.flying && this.hazardCells && this.hazardCells.get(cellKey);
      let hazardSpeed = 1;
      if (hz === 'burn') {
        e.hp -= 20 * dt;
        if (Math.random() < dt * 6) this.addBurst(e.x, e.y, 1, '#ff9a4d', 30, 1.4, 0.3, true);
        if (e.hp <= 0) { this.killEnemy(e, null); return; }
      } else if (hz === 'slow') hazardSpeed = 0.72;
      else if (hz === 'speed') hazardSpeed = 1.32;

      // abilities
      this.updateEnemyAbility(e, dt);
      if (e.dead || e.reached) return;

      // blocking by hero
      const blocked = e.blockedBy && !e.blockedBy.dead && U.dist(e.x, e.y, e.blockedBy.x, e.blockedBy.y) < 70 && !e.flying;
      if (blocked && !e.isBoss) {
        e.atkCd -= dt;
        if (e.atkCd <= 0) {
          e.atkCd = 1.0;
          this.damageHero(18 + (e.def.pts || 1) * 4 + this.waveIndex * 2, e);
        }
        e.facing = U.angle(e.x, e.y, e.blockedBy.x, e.blockedBy.y);
        return;
      }
      // stun / freeze
      if ((e.stunUntil > t) || (e.freezeUntil > t)) {
        if (Math.random() < dt * 4) this.addBurst(e.x, e.y - e.size * 0.3, 1, '#bff4ff', 30, 1.2, 0.25, true);
        return;
      }
      const slow = (e.slowUntil > t ? (e.slowPct || 0) : 0);
      const spd = e.baseSpeed * (1 - slow) * (e.burrowUntil > t ? 1.35 : 1) * hazardSpeed;
      const d = spd * dt;

      if (e.flying) {
        e.dist += d;
        const pr = U.clamp(e.dist / e.total, 0, 1);
        e.progress = pr;
        const p = this.sampleAirPath(e.pathIdx, e.dist);
        const wob = Math.sin(t * 2.2 + e.wobble) * 10;
        e.x = p.x + Math.cos(p.a + Math.PI / 2) * wob;
        e.y = p.y + Math.sin(p.a + Math.PI / 2) * wob;
        e.facing = p.a;
        if (pr >= 1) this.reachBase(e);
      } else {
        e.dist += d;
        e.progress = e.dist / e.total;
        const p = this.samplePath(e.pathIdx, e.dist);
        e.x = p.x; e.y = p.y; e.facing = p.a;
        if (e.dist >= e.total - 1) this.reachBase(e);
      }
    }

    updateEnemyAbility(e, dt) {
      const ab = e.def.ability;
      if (!ab) { this.updateBossAbility(e, dt); return; }
      const t = this.time;
      e.abil.t = (e.abil.t || 0) - dt;
      switch (ab) {
        case 'burrow':
          if (e.abil.t <= 0) {
            e.abil.t = 7;
            e.burrowUntil = t + 1.8;
            this.addBurst(e.x, e.y, 10, '#c9a06a', 60, 2, 0.5, false);
          }
          break;
        case 'heal':
          this.enemies.forEach(o => {
            if (o !== e && !o.dead && o.hp < o.maxHp && U.dist(o.x, o.y, e.x, e.y) < 130) {
              o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.035 * dt);
            }
          });
          if (Math.random() < dt * 2) this.addBurst(e.x, e.y, 1, '#ffb070', 40, 1.5, 0.4, true);
          break;
        case 'shieldAllies':
          if (e.abil.t <= 0) {
            e.abil.t = 6;
            let n = 0;
            this.enemies.forEach(o => {
              if (o !== e && !o.dead && n < 5 && U.dist(o.x, o.y, e.x, e.y) < 170) {
                const sh = 70 + this.waveIndex * 12;
                o.shield = Math.max(o.shield, sh); o.maxShield = Math.max(o.maxShield, sh); n++;
                this.addRing(o.x, o.y, 4, 34, '#ffb070', 0.35, 2);
              }
            });
          }
          break;
        case 'stealth':
          // reveal logic in update loop
          break;
        case 'shieldRegen':
          if (e.shield < e.maxShield && t - (e.lastHit || 0) > 3 && e.empUntil < t) {
            e.shield = Math.min(e.maxShield, e.shield + e.maxShield * 0.06 * dt);
          }
          break;
        case 'hacker':
          if (e.abil.t <= 0) {
            e.abil.t = 6;
            let best = null, bd = 300;
            this.towers.forEach(tw => {
              const d = U.dist(tw.x, tw.y, e.x, e.y);
              if (d < bd) { bd = d; best = tw; }
            });
            if (best) {
              best.disabledUntil = Math.max(best.disabledUntil, t + 2.5);
              this.addBeam(e.x, e.y, best.x, best.y, '#b86bff', 2.5, 0.3, 'lightning');
              this.addText(best.x, best.y - 40, '干扰!', '#d0a6ff', 11);
              AB.Audio.sfx('zap');
            }
          }
          break;
        case 'blink':
          if (e.abil.t <= 0) {
            e.abil.t = 5.5;
            e.dist = Math.min(e.total - 2, e.dist + 80);
            const p = this.samplePath(e.pathIdx, e.dist);
            this.addBurst(e.x, e.y, 8, '#b48cff', 70, 2, 0.4, true);
            e.x = p.x; e.y = p.y;
            this.addBurst(e.x, e.y, 8, '#b48cff', 70, 2, 0.4, true);
          }
          break;
        case 'summon':
          if (e.abil.t <= 0) {
            e.abil.t = 8;
            for (let i = 0; i < 2; i++) {
              const child = this.spawnEnemy(i ? 'priest' : 'stalker', { pathIdx: e.pathIdx, dist: Math.max(0, e.dist - 20 - i * 12), hpMul: 0.32, speedMul: 1.15, mini: true });
              if (child) { child.size *= 0.62; child.reward = Math.round(child.reward * 0.3); }
            }
            this.addRing(e.x, e.y, 10, 70, '#b48cff', 0.5, 3);
          }
          break;
        case 'siege':
          break;
        case 'orbShield':
          break;
      }
      this.updateBossAbility(e, dt);
    }

    updateBossAbility(e, dt) {
      if (!e.isBoss) return;
      const t = this.time;
      const ab = e.def.ability;
      e.abil.t = (e.abil.t || 0) - dt;
      if (ab === 'sandstorm') {
        if (e.abil.t <= 0) {
          e.abil.t = 9;
          this.sandstormUntil = t + 4;
          this.emit('banner', { title: '沙尘风暴', sub: '防御塔射程被压制', color: '#ffb070', small: true });
          this.fx.push({ kind: 'sandstorm', life: 4, maxLife: 4 });
        }
        if (!e.abil.stun || e.abil.stun <= 0) {
          e.abil.stun = 6;
          const tw = this.towers.filter(x => x.disabledUntil < t);
          if (tw.length) {
            const pick = tw[Math.floor(Math.random() * tw.length)];
            pick.disabledUntil = t + 2;
            this.addBeam(e.x, e.y, pick.x, pick.y, '#ff9a4d', 3, 0.35, 'lightning');
            this.addText(pick.x, pick.y - 40, '瘫痪!', '#ff9a8a', 11);
          }
        }
        e.abil.stun = (e.abil.stun || 6) - dt;
      } else if (ab === 'freeze') {
        if (e.abil.t <= 0) {
          e.abil.t = 8;
          this.towers.forEach(tw => {
            if (U.dist(tw.x, tw.y, e.x, e.y) < 200) {
              tw.disabledUntil = Math.max(tw.disabledUntil, t + 3);
              this.addText(tw.x, tw.y - 40, '冻结', '#8fe6ff', 11);
              this.addBurst(tw.x, tw.y, 8, '#bff4ff', 50, 2, 0.5, true);
            }
          });
          this.addRing(e.x, e.y, 30, 210, '#8fe6ff', 0.6, 4);
          AB.Audio.sfx('freeze');
        }
      } else if (ab === 'enrage') {
        if (!e.enraged && e.hp < e.maxHp * 0.5) {
          e.enraged = true;
          e.baseSpeed *= 1.35;
          this.emit('banner', { title: '熔核狂暴', sub: '伊格尼斯进入狂暴', color: '#ff5f3d' });
          this.shake = 10;
          AB.Audio.sfx('boss');
        }
        if (e.enraged && e.abil.t <= 0) {
          e.abil.t = 8;
          for (let i = 0; i < 3; i++) {
            const c = this.spawnEnemy('lava', { pathIdx: 0, dist: Math.max(0, e.dist - 30 - i * 26), hpMul: 0.8 });
            if (c) c.size *= 0.9;
          }
        }
      } else if (ab === 'dropships') {
        if (e.abil.t <= 0) {
          e.abil.t = 9;
          for (let i = 0; i < 2; i++) {
            this.spawnEnemy('mech', { pathIdx: 0, dist: Math.max(0, e.dist - 40 - i * 30), hpMul: 0.5, mini: true });
          }
          this.addRing(e.x, e.y, 20, 120, '#5ff0ff', 0.6, 3);
        }
        if (e.shield < e.maxShield && t - (e.lastHit || 0) > 4 && e.empUntil < t) {
          e.shield = Math.min(e.maxShield, e.shield + 140 * dt);
        }
      } else if (ab === 'dream') {
        if (e.abil.t <= 0) {
          e.abil.t = 9;
          e.dist = Math.min(e.total - 2, e.dist + e.total * 0.07);
          const p = this.samplePath(e.pathIdx, e.dist);
          this.addBurst(e.x, e.y, 18, '#b48cff', 140, 3, 0.7, true);
          e.x = p.x; e.y = p.y;
          this.addBurst(e.x, e.y, 18, '#b48cff', 140, 3, 0.7, true);
        }
        if (!e.cloned && !e.isClone && e.hp < e.maxHp * 0.5) {
          e.cloned = true;
          const clone = this.spawnEnemy('weaver', { pathIdx: 0, dist: Math.max(0, e.dist - 60), hpMul: 0.4 });
          if (clone) {
            clone.isClone = true;
            clone.size *= 0.75;
            clone.reward = 0;
            this.emit('banner', { title: '真假身', sub: '虚空织梦者分裂了', color: '#b48cff', small: true });
          }
        }
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
    }

    reachBase(e) {
      if (e.reached || e.dead) return;
      e.reached = true;
      const dmg = e.isBoss ? 8 : ((e.def.ability === 'siege') ? 5 : 1);
      this.lives -= dmg;
      if (e.isBoss) {
        this.emit('banner', { title: '首领突破防线', sub: '核心受损 -8 · 仍可继续作战', color: '#ff8a8a', small: true });
        this.emit('toast', { text: 'BOSS 突破防线！核心 -8', type: 'red' });
      }
      this.leaks++;
      this.coreFlash = 0.7;
      this.shake = Math.max(this.shake, e.isBoss ? 14 : 7);
      this.emit('coreHit', { dmg });
      AB.Audio.sfx('coreHit');
      this.addBurst(this.base.x, this.base.y, 20, '#ff5f6d', 160, 3.4, 0.7, true);
      this.addText(this.base.x, this.base.y - 60, '-' + dmg, '#ff7b86', 22, true);
      if (this.lives <= 0) { this.lives = 0; this.finish(false); }
    }

    damageHero(amount, from) {
      const h = this.hero;
      if (!h || h.dead) return;
      if (h.invulnUntil > this.time) return;
      h.hp -= amount;
      this.addText(h.x + U.rand(-10, 10), h.y - 40, '-' + Math.round(amount), '#ff9a9a', 11);
      h.hitFlash = 0.12;
      if (h.hp <= 0) {
        h.hp = 0; h.dead = true;
        h.respawnAt = this.time + 12;
        this.addBurst(h.x, h.y, 26, '#8fd0ff', 160, 3, 0.8, true);
        this.emit('heroDown', {});
        AB.Audio.sfx('coreHit');
      }
    }

    reviveHero() {
      const h = this.hero;
      h.dead = false; h.hp = h.maxHp;
      h.x = U.clamp(this.base.x + U.rand(-40, 40), 40, C.W - 40);
      h.y = U.clamp(this.base.y - C.CELL * 1.2, 40, C.H - 40);
      h.invulnUntil = this.time + 1.5;
      this.addRing(h.x, h.y, 10, 110, '#8fd0ff', 0.6, 4);
      this.addBurst(h.x, h.y, 20, '#8fd0ff', 130, 3, 0.7, true);
      this.recomputeBuffs();
    }

    updateHero(dt) {
      const h = this.hero;
      if (!h) return;
      if (h.dead) {
        if (this.time >= h.respawnAt) this.reviveHero();
        return;
      }
      if (h.hitFlash > 0) h.hitFlash -= dt;
      const def = this.heroDef;
      // movement
      if (this.dragTarget) {
        const d = U.dist(h.x, h.y, this.dragTarget.x, this.dragTarget.y);
        if (d > 2) {
          const step = Math.min(d, 300 * dt);
          h.x += (this.dragTarget.x - h.x) / d * step;
          h.y += (this.dragTarget.y - h.y) / d * step;
          this.heroMoved = true;
        }
      }
      h.x = U.clamp(h.x, 30, C.W - 30);
      h.y = U.clamp(h.y, 30, C.H - 30);
      // attack
      h.cd -= dt;
      let target = null, bd = def.range * def.range;
      for (const e of this.enemies) {
        if (e.dead || e.reached || e.hidden) continue;
        if (e.flying && !def.air) continue;
        const d = U.dist2(h.x, h.y, e.x, e.y);
        if (d < bd) { bd = d; target = e; }
      }
      h.target = target;
      if (target && h.cd <= 0) {
        h.cd = def.rate;
        let dmg = def.dmg * this.heroDmgMul;
        const crit = def.crit ? Math.random() < def.crit : false;
        if (crit) dmg *= 2;
        this.damage(target, dmg, def.dmgType, { crit });
        if (def.slow) this.applySlow(target, def.slow, def.slowDur || 1.5);
        if (def.range > 140) {
          this.addBeam(h.x, h.y - 20, target.x, target.y, def.color, 2.2, 0.1);
        } else {
          this.addBeam(h.x + Math.cos(U.angle(h.x, h.y, target.x, target.y)) * 24, h.y - 18, target.x, target.y, def.color, 3, 0.08);
        }
        this.addBurst(target.x, target.y, 3, def.color, 60, 1.8, 0.25, true);
        AB.Audio.sfx('shoot');
      }
      // cooldowns
      h.ultCd = Math.max(0, h.ultCd - dt);
      if (h.ultCd === 0 && !h._ultReady) {
        h._ultReady = true;
        this.emit('ultReady', {});
        AB.Audio.sfx('ultReady');
      }
      if (h.ultCd > 0) h._ultReady = false;
      // blocking assignment
      const blocked = [];
      for (const e of this.enemies) {
        if (e.dead || e.reached || e.flying) continue;
        if (U.dist(e.x, e.y, h.x, h.y) < 62) blocked.push(e);
      }
      blocked.sort((a, b) => b.progress - a.progress);
      const max = def.block || 0;
      this.enemies.forEach(e => { if (e.blockedBy === h) e.blockedBy = null; });
      blocked.slice(0, max).forEach(e => { e.blockedBy = h; });
      this.heroBlockCount = Math.min(blocked.length, max);
    }

    /* ---------------- effects ---------------- */
    addBurst(x, y, n, color, speed, size, life, glow) {
      if (this.particles.length > C.MAX_PARTICLES) n = Math.min(n, 4);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.25 + Math.random() * 0.9);
        const l = life * (0.6 + Math.random() * 0.7);
        this.particles.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: l, maxLife: l, size: size * (0.6 + Math.random() * 0.9),
          color, glow: !!glow, drag: 2.2, grav: glow ? 20 : 90,
        });
      }
    }

    addText(x, y, text, color, size, crit) {
      if (this.texts.length > 70) return;
      this.texts.push({ x, y, vy: crit ? -42 : -28, life: crit ? 0.9 : 0.65, maxLife: crit ? 0.9 : 0.65, text, color, size: size || 12, crit: !!crit });
    }

    addBeam(x1, y1, x2, y2, color, width, life, style) {
      this.fx.push({ kind: 'beam', x1, y1, x2, y2, color, width: width || 2, life: life || 0.12, maxLife: life || 0.12, style: style || 'line' });
    }

    addRing(x, y, r0, r1, color, life, width, fill) {
      this.fx.push({ kind: 'ring', x, y, r0, r1, color, life: life || 0.5, maxLife: life || 0.5, width: width || 3, fill: !!fill });
    }

    /* ---------------- waves ---------------- */
    startWave(early) {
      if (this.phase === 'won' || this.phase === 'lost') return;
      if (this.waveActive) return;
      if (this.waveIndex >= this.waves.length) return;
      const earlyBonus = early ? Math.max(0, Math.ceil(this.prepTimer) * 3 + 6) : 0;
      if (earlyBonus) {
        this.coins += earlyBonus;
        this.addText(this.base.x, this.base.y - 80, '+' + earlyBonus, '#ffcf6a', 16, true);
        this.emit('toast', { text: '提前召唤 +' + earlyBonus + ' 星能币', type: 'gold' });
      }
      const wave = this.waves[this.waveIndex];
      this.currentWave = wave;
      this.waveActive = true;
      this.waveIndex++;
      this.prepTimer = 0;
      this.spawnQueue = [];
      let t0 = 0;
      wave.groups.forEach(g => {
        const def = AB.ENEMIES[g.type] || AB.BOSSES[g.type];
        const count = g.count;
        for (let i = 0; i < count; i++) {
          this.spawnQueue.push({
            at: (g.delay || 0) + i * g.gap,
            type: g.type,
            path: g.path || 0,
            elite: !!g.elite,
            boss: !!g.boss,
          });
        }
        t0 = Math.max(t0, (g.delay || 0) + count * g.gap);
      });
      this.spawnQueue.sort((a, b) => a.at - b.at);
      this.waveElapsed = 0;
      this.waveTotal = t0;
      this.waveStartTime = this.time;
      this.emit('waveStart', { index: this.waveIndex, total: this.waves.length, wave, boss: !!wave.boss });
      AB.Audio.sfx('wave');
      if (wave.boss) {
        const bossDef = AB.BOSSES[this.level.boss] || AB.BOSSES.scorpion;
        this.emit('banner', { title: 'BOSS 来袭', sub: bossDef.name, color: '#ff8a8a', boss: true });
      } else if (wave.elite) {
        this.emit('banner', { title: '精英波次', sub: '最后一波', color: '#ffcf6a', small: true });
      }
      if (this.levelId === 1 && this.waveIndex === 2 && !AB.Save.seenTutorial('earlyWave')) {
        AB.Save.markTutorial('earlyWave');
        this.emitHint('下次等波时点击「提前召唤」，可以换取额外星能币');
      }
    }

    completeWave() {
      if (!this.waveActive) return;
      this.waveActive = false;
      const bonus = 18 + this.waveIndex * 5 + (this.currentWave && this.currentWave.elite ? 20 : 0);
      this.coins += bonus;
      this.addText(this.base.x, this.base.y - 70, '+' + bonus, '#ffcf6a', 17, true);
      this.emit('waveClear', { index: this.waveIndex, total: this.waves.length, bonus });
      if (this.pendingWin) { this.finish(true); return; }
      if (this.waveIndex >= this.waves.length) { this.finish(true); return; }
      this.prepTimer = C.WAVE_GAP;
      if (this.waveIndex === 1) this.emitHint('波次间隙可以升级防御塔，或提前召唤下一波');
      AB.Audio.sfx('coin');
    }

    /* ---------------- update loop ---------------- */
    update(rawDt) {
      this.realTime += rawDt;
      if (this.paused) return;
      if (this.endTimer > 0) {
        this.endTimer -= rawDt;
        if (this.endTimer <= 0) this.sendResult();
      }
      this.updateEffects(rawDt);

      if (this.phase === 'won' || this.phase === 'lost') return;
      if (this.slowmo > 0) {
        this.slowmo -= rawDt;
        if (this.slowmo <= 0) this.timeScale = 1;
      }
      let dt = Math.min(0.05, rawDt) * this.speed * this.timeScale;
      if (dt <= 0) return;
      this.time += dt;

      // prep countdown
      if (!this.waveActive && this.phase === 'prep') {
        this.prepTimer -= dt;
        if (this.prepTimer <= 0) {
          if (this.waveIndex < this.waves.length) this.startWave(false);
          else this.finish(true);
        }
      }
      // spawn queue
      if (this.waveActive) {
        this.waveElapsed += dt;
        while (this.spawnQueue.length && this.spawnQueue[0].at <= this.waveElapsed) {
          const s = this.spawnQueue.shift();
          this.spawnEnemy(s.type, { pathIdx: s.path, elite: s.elite, boss: s.boss });
        }
      }

      // hero — only recompute auras when the commander actually moved
      if (this.heroMoved) {
        this.heroMoved = false;
        this.recomputeBuffs();
      }
      this.updateHero(dt);

      // enemies
      for (let i = 0; i < this.enemies.length; i++) this.updateEnemy(this.enemies[i], dt);

      // reveal / hidden state
      const h = this.hero;
      for (const e of this.enemies) {
        if (e.dead) continue;
        let revealed = false;
        if (e.def.ability === 'stealth') {
          if (e.revealedUntil > this.time) revealed = true;
          if (h && !h.dead && U.dist(e.x, e.y, h.x, h.y) < 165) revealed = true;
          for (const t of this.towers) {
            if (t.typeId === 'frost' && U.dist(t.x, t.y, e.x, e.y) < t.stats.range + 30) { revealed = true; break; }
          }
          e.revealed = revealed;
        }
        e.hidden = ((e.def.ability === 'stealth' && !e.revealed) || e.burrowUntil > this.time);
      }
      // prune
      this.enemies = this.enemies.filter(e => !e.dead && !e.reached);

      // towers
      for (const t of this.towers) {
        t.cd -= dt;
        t.heat = Math.max(0, t.heat - dt * 0.55);
        t.prismIdle = (t.prismIdle || 0) + dt;
        if (t.prismIdle > 2.2) { t.prismStacks = 0; t.prismUid = 0; }
        if (t.empCd > 0) t.empCd -= dt;
        if (t.flash > 0) t.flash -= dt;
        if (t.kind === 'absolutezero') {
          t.freezeCd = (t.freezeCd || 0) - dt;
          if (t.freezeCd <= 0) {
            t.freezeCd = t.stats.freezeEvery || 5.5;
            const range = t.stats.range * (this.sandstormUntil > this.time ? 0.75 : 1);
            const list = this.enemiesInRange(t.x, t.y, range, true);
            if (list.length) {
              this.addRing(t.x, t.y, 16, range, '#bff4ff', 0.55, 4);
              this.addBurst(t.x, t.y, 20, '#bff4ff', 130, 3, 0.6, true);
              list.forEach(e2 => {
                e2.freezeUntil = Math.max(e2.freezeUntil || 0, this.time + (t.stats.freezeDur || 1.4));
                e2.revealedUntil = this.time + 2;
                this.addText(e2.x, e2.y - 30, '冻结', '#bff4ff', 10);
              });
              AB.Audio.sfx('freeze');
            }
          }
        }
        if (t.disabledUntil > this.time) continue;
        if (t.cd > 0) continue;
        const target = this.findTarget(t);
        if (target) {
          let rate = t.stats.rate;
          if (t.kind === 'gatling') rate = t.stats.rate / (1 + (t.base.rampMax || 0.7) * t.heat);
          t.cd = rate;
          t.prismIdle = 0;
          this.fire(t, target);
        } else {
          t.cd = Math.min(t.cd, 0.08);
        }
      }

      // projectiles
      for (const p of this.projectiles) {
        p.t += dt / p.dur;
        if (p.t >= 1) {
          p.tx = p.target && !p.target.dead ? p.target.x : p.tx;
          p.ty = p.target && !p.target.dead ? p.target.y : p.ty;
          this.projectileImpact(p);
          p.done = true;
        } else {
          if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y; }
        }
      }
      this.projectiles = this.projectiles.filter(p => !p.done);

      // pools & zones
      for (const pool of this.pools) {
        pool.life -= dt;
        pool.tick = (pool.tick || 0) - dt;
        if (pool.tick <= 0) {
          pool.tick = 0.35;
          for (const e of this.enemies) {
            if (e.dead || e.flying) continue;
            if (U.dist(e.x, e.y, pool.x, pool.y) < pool.r) {
              if (pool.dpsPct) this.damage(e, e.maxHp * pool.dpsPct * 0.35, 'poison', { from: pool.from });
              else this.damage(e, pool.dps * 0.35, pool.type === 'fire' ? 'fire' : 'poison', { from: pool.from });
            }
          }
          if (pool.type === 'acid') this.addBurst(pool.x + U.rand(-pool.r, pool.r) * 0.6, pool.y + U.rand(-pool.r, pool.r) * 0.6, 1, pool.color, 20, 1.8, 0.4, true);
        }
      }
      this.pools = this.pools.filter(p => p.life > 0);
      for (const f of this.fx) {
        f.life -= dt;
        if (f.kind === 'rain') {
          f.tick -= dt;
          if (f.tick <= 0) {
            f.tick = 0.42;
            this.enemies.forEach(e => {
              if (!e.dead && U.dist(e.x, e.y, f.x, f.y) < f.r) {
                this.damage(e, f.dps, 'fire', {});
                this.applyBurn(e, 10, 2);
              }
            });
            this.addBurst(f.x + U.rand(-f.r, f.r) * 0.6, f.y + U.rand(-f.r, f.r) * 0.6, 4, '#ff9a4d', 100, 2.6, 0.4, true);
            this.addRing(f.x, f.y, 10, f.r, '#ff9a4d', 0.35, 2);
          }
        } else if (f.kind === 'slashTick') {
          f.tick -= dt;
          if (f.tick <= 0 && f.hits > 0) {
            f.tick = f.interval; f.hits--;
            const e = f.target;
            if (e && !e.dead) {
              this.damage(e, f.dmg, 'true', {});
              this.addBurst(e.x, e.y, 8, f.color, 120, 2.4, 0.4, true);
              this.shake = Math.max(this.shake, 2);
            }
          }
        }
      }
      this.fx = this.fx.filter(f => f.life > 0);

      // boss ref
      this.boss = null;
      for (const e of this.enemies) if (e.isBoss && !e.dead && !e.isClone) { this.boss = e; break; }
      if (!this.boss) for (const e of this.enemies) if (e.isBoss && !e.dead) { this.boss = e; break; }

      // pending win (boss killed)
      if (this.pendingWin && !this.waveActive) this.finish(true);
      if (this.pendingWin && this.enemies.filter(e => e.isBoss).length === 0) {
        this.pendingWin = false;
        this.finish(true);
      }

      // wave completion
      if (this.waveActive && !this.spawnQueue.length) {
        const alive = this.enemies.length;
        if (alive === 0) this.completeWave();
      }

      if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 34);
      if (this.coreFlash > 0) this.coreFlash = Math.max(0, this.coreFlash - rawDt * 1.6);
    }

    updateEffects(dt) {
      for (const p of this.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx -= p.vx * Math.min(1, p.drag * dt);
        p.vy -= p.vy * Math.min(1, p.drag * dt);
        p.vy += p.grav * dt;
      }
      this.particles = this.particles.filter(p => p.life > 0);
      for (const t of this.texts) {
        t.life -= dt; t.y += t.vy * dt; t.vy += 34 * dt;
      }
      this.texts = this.texts.filter(t => t.life > 0);
    }

    applyBurn(e, dps, dur) {
      e.burnUntil = Math.max(e.burnUntil || 0, this.time + dur);
      e.burnDps = Math.max(e.burnDps || 0, dps);
    }

    /* ---------------- finish ---------------- */
    finish(win) {
      if (this.phase === 'won' || this.phase === 'lost') return;
      this.phase = win ? 'won' : 'lost';
      this.timeScale = 1;
      this.endTimer = win ? 1.5 : 1.0;
      const lives = Math.max(0, this.lives);
      let stars = 0;
      if (win) stars = lives >= Math.max(1, this.maxLives - 2) ? 3 : lives >= Math.ceil(this.maxLives * 0.5) ? 2 : 1;
      let cores = 0, firstClear = false, score = 0, streak = 0;
      if (win) {
        AB.Audio.sfx('victory');
        if (this.mode === 'campaign') {
          firstClear = AB.Save.setStars(this.levelId, stars);
          cores = firstClear ? (18 + stars * 8 + (this.level.boss ? 12 : 0)) : stars * 2;
          AB.Save.addCores(cores);
        } else if (this.mode === 'daily') {
          score = stars * 1000 + lives * 80 + this.waveIndex * 30;
          const wasDone = AB.Save.isDailyToday();
          streak = AB.Save.recordDaily(score);
          cores = wasDone ? 8 : 30 + Math.min(30, streak * 5);
          AB.Save.addCores(cores);
        } else {
          score = this.waveIndex;
          AB.Save.recordEndless(this.waveIndex);
          cores = Math.min(70, Math.round(8 + this.waveIndex * 1.6));
          AB.Save.addCores(cores);
        }
      } else {
        AB.Audio.sfx('defeat');
        if (this.mode === 'endless') AB.Save.recordEndless(this.waveIndex);
      }
      if (win) AB.Save.recordRun(this.kills, true);
      else AB.Save.recordRun(this.kills, false);
      this.result = {
        win, stars, lives, maxLives: this.maxLives, kills: this.kills,
        wave: this.waveIndex, waves: this.waves.length, mode: this.mode,
        levelId: this.levelId, levelName: this.level.name, cores, firstClear,
        score, streak, duration: this.time, coins: this.coins, leaks: this.leaks,
        nextId: this.levelId < 30 ? this.levelId + 1 : null,
      };
      this.emit('finish', this.result);
      if (!win) AB.Audio.stopMusic();
    }

    sendResult() {
      if (this.finished) return;
      this.finished = true;
      this.emit('end', this.result);
      if (this.onFinish) this.onFinish(this.result);
    }

    /* ---------------- input ---------------- */
    tap(wx, wy) {
      if (this.phase === 'won' || this.phase === 'lost' || this.paused) return;
      if (this.ultAiming) {
        this.useUlt(wx, wy);
        return;
      }
      const t = this.towerAt(wx, wy);
      if (t) {
        this.selected = t;
        this.buildType = null;
        AB.Audio.sfx('select');
        this.emit('selectTower', { tower: t });
        return;
      }
      if (this.buildType) {
        const pad = this.padAt(wx, wy);
        if (pad) {
          this.buildTower(this.buildType, pad);
        } else {
          this.emit('toast', { text: '只能建造在发光的地面基座上', type: 'red' });
          AB.Audio.sfx('error');
        }
        return;
      }
      if (this.selected) { this.selected = null; this.emit('deselect', {}); }
    }

    pointerDown(wx, wy) {
      if (this.ultAiming) { this.useUlt(wx, wy); return true; }
      const h = this.hero;
      if (h && !h.dead && U.dist(wx, wy, h.x, h.y) < 62) {
        this.draggingHero = true;
        this.dragTarget = { x: wx, y: wy };
        return true;
      }
      return false;
    }

    pointerMove(wx, wy) {
      if (this.draggingHero) {
        this.dragTarget = { x: U.clamp(wx, 24, C.W - 24), y: U.clamp(wy, 24, C.H - 24) };
        return true;
      }
      return false;
    }

    pointerUp(wx, wy) {
      if (this.draggingHero) {
        this.draggingHero = false;
        this.dragTarget = null;
        return true;
      }
      return false;
    }

    emit(type, data) {
      if (this.handler) this.handler(type, data || {});
    }

    emitHint(text) {
      if (!text) return;
      this.emit('hint', { text });
    }

    /* ---------------- misc ---------------- */
    isBuildableCell(c, r) { return this.padMap.has(c + ',' + r); }
    cellOf(x, y) { return { c: Math.floor(x / C.CELL), r: Math.floor(y / C.CELL) }; }

    heroUltFraction() {
      if (!this.hero) return 0;
      const max = this.ultCdMax();
      return max > 0 ? 1 - this.hero.ultCd / max : 1;
    }

    wavePreview() {
      if (this.waveActive) return null;
      if (this.waveIndex >= this.waves.length) return null;
      return this.waves[this.waveIndex];
    }

    timeToNext() {
      if (this.waveActive) return 0;
      return Math.max(0, this.prepTimer);
    }

    bossHpFraction() {
      return this.boss ? U.clamp(this.boss.hp / this.boss.maxHp, 0, 1) : 0;
    }
  }

  AB.Game = Game;
})(window.AB);
