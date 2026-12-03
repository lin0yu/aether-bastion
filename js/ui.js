/* 星穹防线 — DOM UI */
(function (AB) {
  const U = AB.U, A = AB.Assets;
  const UI = { app: null, game: null, chapter: 0, panelSig: '', previewSig: '', toastN: 0, result: null };
  const $ = id => document.getElementById(id);
  const E = UI.el = {};

  const iconURL = (col, row) => A.spriteURL('icons', col, row);
  const heroURL = h => A.spriteURL('units', h.atlas[0], h.atlas[1]);

  function imgStyle(name, col, row) {
    const m = A.MANIFEST[name];
    const x = m.cols > 1 ? (col / (m.cols - 1)) * 100 : 0;
    const y = m.rows > 1 ? (row / (m.rows - 1)) * 100 : 0;
    return `background-image:url(${m.src});background-size:${m.cols * 100}% ${m.rows * 100}%;background-position:${x}% ${y}%;background-repeat:no-repeat`;
  }

  function setText(el, txt) {
    if (el && el.textContent !== String(txt)) el.textContent = txt;
  }

  /* ================= init ================= */
  UI.init = function (app) {
    UI.app = app;
    ['scr-title', 'scr-levels', 'scr-tech', 'game-ui', 'hud-lives', 'hud-coins', 'hud-wave',
      'hud-chapter', 'hud-level-name', 'btn-pause', 'btn-speed', 'boss-bar', 'boss-name', 'boss-fill',
      'boss-hp', 'boss-shield', 'mission-chip', 'mission-mod', 'hero-btn', 'hero-img', 'hero-hp-fill',
      'hero-tag', 'ult-btn', 'ult-img', 'ult-cd', 'wave-preview', 'wave-timer', 'btn-wave',
      'wave-btn-label', 'wave-bonus', 'tower-list', 'selected-panel', 'sp-img', 'sp-name', 'sp-level',
      'sp-dps', 'sp-stats', 'sp-actions', 'sp-branches', 'hint-toast', 'combo-toast', 'overlay-pause',
      'overlay-result', 'result-kicker', 'result-title', 'result-sub', 'result-stars', 'reward-cores',
      'reward-kills', 'reward-waves', 'pause-sub', 'chapter-tabs', 'chapter-banner', 'chapter-kicker',
      'chapter-name', 'chapter-desc', 'chapter-stars', 'level-grid', 'levels-cores', 'levels-stars',
      'tech-list', 'tech-cores', 'daily-state', 'endless-state', 'tech-state', 'stat-stars',
      'stat-cores', 'stat-best', 'title-progress', 'btn-daily', 'btn-endless', 'hero-select',
      'toast-wrap'].forEach(id => E[id] = $(id));
    E.towerBar = $('tower-bar');
    E.heroDock = $('hero-dock');
    E.wavePanel = $('wave-panel');
    E.towerList = $('tower-list');
    E.chapterTabs = $('chapter-tabs');
    E.levelGrid = $('level-grid');
    E.heroSelect = $('hero-select');
    E.techList = $('tech-list');
    E.spActions = $('sp-actions');
    E.spBranches = $('sp-branches');
    E.screens = { title: $('scr-title'), levels: $('scr-levels'), tech: $('scr-tech') };

    UI.buildShop();
    UI.bind();
    UI.renderTitle();
    UI.showScreen('title');
  };

  UI.bind = function () {
    $('btn-start').addEventListener('click', () => UI.openLevels());
    $('btn-daily').addEventListener('click', () => UI.startDaily());
    $('btn-endless').addEventListener('click', () => UI.startEndless());
    $('btn-tech').addEventListener('click', () => UI.showScreen('tech'));
    $('btn-levels-back').addEventListener('click', () => UI.showScreen('title'));
    $('btn-tech-back').addEventListener('click', () => UI.showScreen('title'));
    $('btn-sound').addEventListener('click', () => UI.toggleSound());
    $('btn-music').addEventListener('click', () => UI.toggleMusic());
    $('btn-pause').addEventListener('click', () => UI.openPause());
    $('btn-resume').addEventListener('click', () => UI.closePause());
    $('btn-restart').addEventListener('click', () => { UI.closePause(true); UI.app.restart(); });
    $('btn-quit').addEventListener('click', () => { UI.closePause(true); UI.app.quit(); });
    $('btn-speed').addEventListener('click', () => UI.toggleSpeed());
    $('btn-wave').addEventListener('click', () => { if (UI.game) UI.game.startWave(true); });
    $('hero-btn').addEventListener('click', () => {
      if (!UI.game) return;
      const d = UI.game.heroDef;
      UI.toast(`${d.name} · ${d.passive}`, 'gold');
    });
    $('ult-btn').addEventListener('click', () => UI.useUlt());
    $('panel-close').addEventListener('click', () => { if (UI.game) { UI.game.selected = null; UI.game.emit('deselect'); } });

    E.levelGrid.addEventListener('click', e => {
      const card = e.target.closest('.level-card');
      if (!card) return;
      const id = +card.dataset.level;
      if (!AB.Save.isUnlocked(id)) { UI.toast('先通关上一关才能解锁', 'red'); AB.Audio.sfx('error'); return; }
      UI.app.startLevel(id, 'campaign');
    });
    E.chapterTabs.addEventListener('click', e => {
      const tab = e.target.closest('.chapter-tab');
      if (!tab) return;
      const ch = +tab.dataset.ch;
      if (tab.classList.contains('locked')) { UI.toast('通关上一章全部关卡后解锁', 'red'); AB.Audio.sfx('error'); return; }
      UI.chapter = ch; UI.renderLevels(); UI.app.setMenuTheme(AB.CHAPTERS[ch].theme);
    });
    E.heroSelect.addEventListener('click', e => {
      const chip = e.target.closest('.hero-chip');
      if (!chip) return;
      const id = chip.dataset.hero;
      if (chip.classList.contains('locked')) {
        const h = AB.HERO_MAP[id];
        UI.toast(`通关第 ${h.unlock} 关解锁 ${h.short}`, 'red'); AB.Audio.sfx('error'); return;
      }
      if (AB.Save.setHero(id)) {
        AB.Audio.sfx('select');
        UI.renderLevels();
        UI.toast(`已选择指挥官 · ${AB.HERO_MAP[id].name}`, 'gold');
      }
    });
    E.techList.addEventListener('click', e => {
      const btn = e.target.closest('.tech-buy');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.tech;
      const r = AB.Save.buyTech(id);
      if (r === 'ok') {
        AB.Audio.sfx('upgrade');
        UI.renderTech(); UI.renderTitle();
        UI.toast('星穹科技已强化', 'gold');
      } else if (r === 'poor') { UI.toast('星核不足', 'red'); AB.Audio.sfx('error'); }
    });
    E.towerList.addEventListener('click', e => {
      const btn = e.target.closest('.tower-btn');
      if (!btn || !UI.game) return;
      UI.game.selectBuild(btn.dataset.type);
      UI.sync(UI.game);
    });
    E.spActions.addEventListener('click', e => {
      const btn = e.target.closest('button[data-act]');
      if (!btn || !UI.game || !UI.game.selected) return;
      const g = UI.game, t = g.selected;
      if (btn.dataset.act === 'upgrade') {
        if (t.level < 3) {
          const cost = g.price(t.def.upgrades[t.level - 1].cost);
          if (g.coins < cost) {
            UI.toast(`星能币不足，还差 ${cost - g.coins}`, 'red');
            AB.Audio.sfx('error');
            return;
          }
          if (g.upgradeTower(t)) { UI.rebuildPanel(); UI.toast('防御塔已升级', 'gold'); }
        }
      } else if (btn.dataset.act === 'sell') {
        g.sellTower(t); UI.hidePanel();
      }
      UI.sync(g);
    });
    E.spBranches.addEventListener('click', e => {
      const btn = e.target.closest('button[data-branch]');
      if (!btn || !UI.game || !UI.game.selected) return;
      const g = UI.game, t = g.selected;
      const br = btn.dataset.branch === 'A' ? t.def.branchA : t.def.branchB;
      const cost = g.price(br.cost);
      if (g.coins < cost) {
        UI.toast(`星能币不足，还差 ${cost - g.coins}`, 'red');
        AB.Audio.sfx('error');
        return;
      }
      if (g.branchTower(t, btn.dataset.branch)) {
        UI.rebuildPanel();
        UI.banner(br.name, '终极形态已解锁', t.def.color, true);
        AB.Audio.sfx('upgrade');
      }
      UI.sync(g);
    });

    $('btn-next').addEventListener('click', () => UI.app.next());
    $('btn-retry').addEventListener('click', () => { UI.hideResult(); UI.app.restart(); });
    $('btn-home').addEventListener('click', () => { UI.hideResult(); UI.app.quit(); });
    $('btn-share').addEventListener('click', () => UI.share());
    $('btn-tg-sound').addEventListener('click', () => UI.toggleSound());
    $('btn-tg-music').addEventListener('click', () => UI.toggleMusic());
    $('btn-tg-shake').addEventListener('click', () => {
      const on = !AB.Save.setting('shake');
      AB.Save.setting('shake', on);
      $('btn-tg-shake').classList.toggle('active', on);
      if (on) AB.Audio.haptic(18);
    });
  };

  UI.buildShop = function () {
    E.towerList.innerHTML = AB.TOWERS.map((t, i) => `
      <button class="tower-btn" data-type="${t.id}" style="--tc:${t.color}">
        <span class="hotkey">${i + 1}</span>
        <img src="${iconURL(t.icon[0], t.icon[1])}" alt="">
        <span class="tb-name">${t.name.replace('防御', '')}</span>
        <span class="tb-cost"><svg><use href="#i-coin"/></svg><b data-cost>${t.cost}</b></span>
      </button>`).join('');
  };

  /* ================= screens ================= */
  UI.showScreen = function (name) {
    Object.keys(E.screens).forEach(k => E.screens[k].classList.toggle('active', k === name));
    E['game-ui'].classList.add('hidden');
    if (name === 'title') { UI.renderTitle(); UI.app.setMenuTheme('void'); }
    if (name === 'levels') { UI.renderLevels(); UI.app.setMenuTheme(AB.CHAPTERS[UI.chapter].theme); }
    if (name === 'tech') { UI.renderTech(); UI.app.setMenuTheme('void'); }
    UI.updateToolButtons();
  };

  UI.openLevels = function () {
    let ch = 0;
    AB.CHAPTERS.forEach(c => { if (AB.Save.chapterCleared(c.id) || AB.Save.isUnlocked(c.id * 6 + 1)) ch = c.id; });
    UI.chapter = Math.max(UI.chapter, ch);
    // default to highest chapter with progress
    const mc = AB.Save.maxCleared();
    if (mc > 0) UI.chapter = U.clamp(Math.floor((mc - 1) / 6), 0, 4);
    UI.showScreen('levels');
    AB.Audio.sfx('click');
  };

  UI.renderTitle = function () {
    const d = AB.Save.data;
    setText(E['stat-stars'], AB.Save.totalStars());
    setText(E['stat-cores'], d.cores);
    setText(E['stat-best'], d.bestEndless || 0);
    const mc = AB.Save.maxCleared();
    const ch = Math.min(4, Math.floor(mc / 6));
    setText(E['title-progress'], mc >= 30 ? '全 30 关已通关' : `第 ${ch + 1} 章 · 已解锁 ${Math.min(30, mc + 1)} 关`);
    const daily = d.daily;
    if (daily.done && daily.date === UI.today()) {
      setText(E['daily-state'], `今日已完成 · 连击 ${daily.streak || 1}`);
    } else {
      setText(E['daily-state'], '2 条词缀 · 每日星核');
    }
    setText(E['endless-state'], `最佳 ${d.bestEndless || 0} 波`);
    const maxed = AB.TECH.every(t => AB.Save.techLevel(t.id) >= t.max);
    setText(E['tech-state'], maxed ? '科技已全满' : `${AB.TECH.reduce((n, t) => n + AB.Save.techLevel(t.id), 0)} 级已点亮`);
    UI.updateToolButtons();
  };

  UI.today = function () {
    const dt = new Date();
    return `${dt.getFullYear()}-${U.pad(dt.getMonth() + 1)}-${U.pad(dt.getDate())}`;
  };

  UI.renderLevels = function () {
    const ch = AB.CHAPTERS[UI.chapter];
    E.chapterTabs.innerHTML = AB.CHAPTERS.map((c, i) => {
      const locked = i > 0 && !AB.Save.chapterCleared(i - 1);
      return `<button class="chapter-tab ${i === UI.chapter ? 'active' : ''} ${locked ? 'locked' : ''}"
        data-ch="${i}" style="--ch-color:${c.color}">
        <span class="ch-num">0${i + 1}</span>${c.name}${locked ? '<svg class="lock"><use href="#i-lock"/></svg>' : ''}
      </button>`;
    }).join('');
    E['chapter-banner'].querySelector('.chapter-bg').style.backgroundImage = `url(assets/bg/${ch.theme}.jpg)`;
    setText(E['chapter-kicker'], `CHAPTER 0${ch.id + 1} · ${ch.en}`);
    setText(E['chapter-name'], ch.name);
    setText(E['chapter-desc'], ch.desc);
    setText(E['chapter-stars'], AB.Save.chapterStars(ch.id));
    const levels = AB.LEVELS.filter(l => l.ch === UI.chapter);
    E.levelGrid.innerHTML = levels.map(l => {
      const stars = AB.Save.starsOf(l.id);
      const locked = !AB.Save.isUnlocked(l.id);
      const boss = AB.BOSS_BY_LEVEL[l.id];
      return `<button class="level-card ${locked ? 'locked' : ''} ${stars ? 'cleared' : ''}"
          data-level="${l.id}" style="--ch-color:${ch.color}">
        <div class="lc-top">
          <span class="lc-num">LEVEL ${U.pad(l.id)}</span>
          ${boss ? '<span class="lc-boss">BOSS</span>' : ''}
        </div>
        <div class="lc-name">${l.name}</div>
        <div class="lc-sub">${l.waves} 波 · ${boss ? '章节首领' : '精英守军'}</div>
        <div class="lc-stars">${[1, 2, 3].map(i => `<svg class="${i <= stars ? 'on' : ''}"><use href="#i-star"/></svg>`).join('')}</div>
        ${locked ? '<svg class="lc-lock"><use href="#i-lock"/></svg>' : ''}
      </button>`;
    }).join('');
    setText(E['levels-cores'], AB.Save.data.cores);
    setText(E['levels-stars'], AB.Save.totalStars());
    const unlockedHeroes = AB.Save.maxCleared();
    E.heroSelect.innerHTML = AB.HEROES.map(h => {
      const locked = h.unlock > 1 && unlockedHeroes < h.unlock;
      return `<button class="hero-chip ${AB.Save.data.hero === h.id ? 'active' : ''} ${locked ? 'locked' : ''}" data-hero="${h.id}">
        <img src="${heroURL(h)}" alt="">
        <span class="hc-name">${h.short}<span class="hc-role">${h.ult}</span></span>
        ${locked ? '<svg class="hc-lock"><use href="#i-lock"/></svg>' : ''}
      </button>`;
    }).join('');
  };

  UI.renderTech = function () {
    setText(E['tech-cores'], AB.Save.data.cores);
    E.techList.innerHTML = AB.TECH.map(t => {
      const lv = AB.Save.techLevel(t.id);
      const cost = AB.Save.techCost(t.id);
      const max = lv >= t.max;
      const poor = cost != null && AB.Save.data.cores < cost;
      return `<div class="tech-card" style="--c:${t.color}">
        <div class="tech-head">
          <div class="tech-ico"><img src="${iconURL(t.icon[0], t.icon[1])}" alt=""></div>
          <div class="tech-name">${t.name}</div>
          <div class="tech-lv">Lv.${lv}/${t.max}</div>
        </div>
        <div class="tech-desc">${t.desc}</div>
        <div class="tech-nodes">${Array.from({ length: t.max }, (_, i) => `<i class="tnode ${i < lv ? 'on' : ''}"></i>`).join('')}</div>
        <button class="tech-buy ${max ? 'max' : ''}" data-tech="${t.id}" ${max || poor ? 'disabled' : ''}>
          ${max ? '已满级' : `<span>强化 ${lv + 1} 级</span><span class="cost"><svg><use href="#i-crystal"/></svg>${cost}</span>`}
        </button>
      </div>`;
    }).join('');
  };

  /* ================= game enter ================= */
  UI.enterGame = function (game) {
    UI.game = game;
    UI.panelSig = '';
    UI.previewSig = '';
    E['game-ui'].classList.remove('hidden');
    Object.values(E.screens).forEach(el => el.classList.remove('active'));
    E['overlay-pause'].classList.add('hidden');
    UI.hideResult();
    UI.hidePanel();
    const def = game.heroDef;
    E['hero-img'].src = heroURL(def);
    E['ult-img'].src = iconURL(def.ultIcon[0], def.ultIcon[1]);
    setText(E['hud-chapter'], `CHAPTER 0${game.chapter.id + 1}`);
    setText(E['hud-level-name'], game.level.name);
    setText(E['mission-mod'], game.mode === 'daily'
      ? '每日挑战 · ' + game.dailyMods.map(m => m.name).join(' / ')
      : game.mode === 'endless' ? '无尽试炼 · 每 10 波首领'
        : game.chapter.mods);
    E.wavePanel.classList.toggle('final', !!game.level.boss);
    UI.last = {};
    UI.sync(game);
  };

  /* ================= sync ================= */
  UI.sync = function (game) {
    if (!UI.game || !game) return;
    setText(E['hud-lives'], game.lives);
    setText(E['hud-coins'], game.coins);
    const total = game.mode === 'endless' ? '∞' : game.waves.length;
    setText(E['hud-wave'], `${game.waveIndex}/${total}`);

    // shop
    const coins = game.coins;
    E.towerList.querySelectorAll('.tower-btn').forEach(btn => {
      const type = btn.dataset.type;
      const cost = game.towerCost(type);
      const b = btn.querySelector('[data-cost]');
      if (b) setText(b, cost);
      btn.classList.toggle('poor', coins < cost);
      btn.classList.toggle('selected', game.buildType === type);
    });

    // wave panel
    const active = game.waveActive;
    const phaseDone = game.phase === 'won' || game.phase === 'lost';
    if (active) {
      setText(E['wave-timer'], `${U.fmtTime(game.time - game.waveStartTime)}`);
      E['wave-timer'].previousElementSibling.textContent = `WAVE ${game.waveIndex} / ${total}`;
      setText(E['wave-btn-label'], '进攻中');
      setText(E['wave-bonus'], '');
      E['btn-wave'].disabled = true;
      E['btn-wave'].classList.remove('active');
    } else if (!phaseDone && game.waveIndex < game.waves.length) {
      setText(E['wave-timer'], U.fmtTime(game.prepTimer));
      E['wave-timer'].previousElementSibling.textContent = 'NEXT WAVE';
      setText(E['wave-btn-label'], '提前召唤');
      const bonus = Math.max(0, Math.ceil(game.prepTimer) * 3 + 6);
      setText(E['wave-bonus'], '+' + bonus);
      E['btn-wave'].disabled = false;
      E['btn-wave'].classList.add('active');
    } else {
      setText(E['wave-timer'], '--:--');
      E['wave-timer'].previousElementSibling.textContent = 'FINAL';
      setText(E['wave-btn-label'], phaseDone ? '战斗结束' : '最后一波');
      setText(E['wave-bonus'], '');
      E['btn-wave'].disabled = true;
      E['btn-wave'].classList.remove('active');
    }

    // preview
    const pv = active ? game.currentWave : (game.waveIndex < game.waves.length ? game.waves[game.waveIndex] : null);
    const sig = pv ? `${game.waveIndex}-${active}-${pv.boss}-${pv.preview.map(p => p.type + p.count).join(',')}` : 'none';
    if (sig !== UI.previewSig) {
      UI.previewSig = sig;
      UI.renderPreview(pv);
    }

    // boss
    if (game.boss) {
      E['boss-bar'].classList.remove('hidden');
      setText(E['boss-name'], game.boss.def.name);
      const hpf = U.clamp(game.boss.hp / game.boss.maxHp, 0, 1);
      E['boss-fill'].style.width = (hpf * 100).toFixed(1) + '%';
      setText(E['boss-hp'], Math.ceil(hpf * 100) + '%');
      if (game.boss.maxShield > 0) {
        E['boss-shield'].style.width = (U.clamp(game.boss.shield / game.boss.maxShield, 0, 1) * 100).toFixed(1) + '%';
      } else E['boss-shield'].style.width = '0%';
    } else {
      E['boss-bar'].classList.add('hidden');
    }

    // hero
    const h = game.hero;
    if (h) {
      E['hero-hp-fill'].style.width = (U.clamp(h.hp / h.maxHp, 0, 1) * 100).toFixed(1) + '%';
      if (h.dead) {
        setText(E['hero-tag'], `复活 ${Math.max(0, Math.ceil(h.respawnAt - game.time))}s`);
        E['ult-btn'].disabled = true;
        E['ult-btn'].classList.remove('ready');
        E['ult-cd'].style.setProperty('--pct', '100%');
        setText(E['ult-cd'], '');
      } else {
        setText(E['hero-tag'], game.heroDef.short);
        const cd = h.ultCd;
        const max = game.ultCdMax();
        const ready = cd <= 0 && !phaseDone;
        E['ult-btn'].disabled = !ready;
        E['ult-btn'].classList.toggle('ready', ready);
        E['ult-cd'].style.setProperty('--pct', ((cd / max) * 100).toFixed(1) + '%');
        setText(E['ult-cd'], ready ? '' : Math.ceil(cd));
      }
    }

    // speed label
    const sl = E['btn-speed'].querySelector('.speed-label');
    if (sl) setText(sl, game.speed + '×');
    E['btn-speed'].classList.toggle('active', game.speed > 1);

    // selected panel
    UI.syncPanel(game);
  };

  UI.renderPreview = function (wave) {
    if (!wave) { E['wave-preview'].innerHTML = ''; return; }
    const items = [];
    if (wave.boss) {
      const bd = AB.BOSSES[gameBossId(wave)] || AB.BOSSES.scorpion;
      items.push(`<div class="enemy-chip" style="border-color:rgba(255,95,109,.45)"><span class="ec" style="${imgStyle('bosses', bd.sprite[0], bd.sprite[1])}"></span><b>!</b></div>`);
    }
    wave.preview.slice(0, 6).forEach(p => {
      const def = AB.ENEMIES[p.type] || AB.BOSSES[p.type];
      if (!def) return;
      const atlas = AB.ENEMIES[p.type] ? 'enemies' : 'bosses';
      items.push(`<div class="enemy-chip"><span class="ec" style="${imgStyle(atlas, def.sprite[0], def.sprite[1])}"></span><b>${p.count}</b></div>`);
    });
    if (wave.preview.length > 6) items.push(`<span class="more">+${wave.preview.length - 6}</span>`);
    E['wave-preview'].innerHTML = items.join('');
  };

  function gameBossId(wave) {
    if (AB.BOSSES[wave.groups[0] && wave.groups[0].type]) return wave.groups[0].type;
    if (wave.boss && UI.game) {
      return UI.game.level.boss || 'scorpion';
    }
    return 'scorpion';
  }

  UI.syncPanel = function (game) {
    const t = game.selected;
    if (!t) { UI.hidePanel(); return; }
    const sig = `${t.uid}-${t.level}-${t.branchKey}-${game.phase}-${game.buffVersion || 0}`;
    if (sig !== UI.panelSig) { UI.panelSig = sig; UI.rebuildPanel(); }
    E['selected-panel'].classList.remove('hidden');
    E['selected-panel'].classList.add('show');
    UI.updatePanelState(game);
  };

  UI.updatePanelState = function (game) {
    const t = game.selected;
    if (!t) return;
    const up = E.spActions.querySelector('button[data-act="upgrade"]');
    if (up) {
      const cost = +up.dataset.cost;
      const poor = game.coins < cost;
      if (up.disabled !== poor) up.disabled = poor;
      up.classList.toggle('poor', poor);
    }
    const sell = E.spActions.querySelector('button[data-act="sell"]');
    if (sell) {
      const val = Math.floor(t.invested * AB.CFG.SELL_RATE);
      const small = sell.querySelector('small');
      if (small && small.textContent !== '+' + val) small.textContent = '+' + val;
    }
    E.spBranches.querySelectorAll('button[data-branch]').forEach(btn => {
      const br = btn.dataset.branch === 'A' ? t.def.branchA : t.def.branchB;
      const cost = game.price(br.cost);
      const poor = game.coins < cost;
      if (btn.disabled !== poor) btn.disabled = poor;
      btn.classList.toggle('poor', poor);
    });
  };

  UI.hidePanel = function () {
    E['selected-panel'].classList.remove('show');
    E['selected-panel'].classList.add('hidden');
    UI.panelSig = '';
  };

  UI.rebuildPanel = function () {
    const game = UI.game;
    if (!game || !game.selected) return;
    const t = game.selected;
    const b = t.branch;
    const s = t.stats;
    const name = b ? b.name : t.def.name;
    E['sp-img'].src = iconURL(t.def.icon[0], t.def.icon[1]);
    setText(E['sp-name'], name);
    setText(E['sp-level'], `Lv.${t.level} · ${AB.DMG_TYPE_CN[t.def.dmgType]}${t.branchKey ? ' · 终极形态' : ''}`);
    setText(E['sp-dps'], Math.round(t.dps));
    E['sp-stats'].innerHTML = `
      <div class="sp-stat"><span>伤害</span><b>${Math.round(s.dmg)}</b></div>
      <div class="sp-stat"><span>射程</span><b>${Math.round(s.range)}</b></div>
      <div class="sp-stat"><span>攻速</span><b>${(1 / s.rate).toFixed(1)}/s</b></div>
      ${s.aoe ? `<div class="sp-stat"><span>范围</span><b>${Math.round(s.aoe)}</b></div>` : ''}
      ${s.chain ? `<div class="sp-stat"><span>连锁</span><b>${s.chain}</b></div>` : ''}
      ${s.slow ? `<div class="sp-stat"><span>减速</span><b>${Math.round(s.slow * 100)}%</b></div>` : ''}
      ${s.poison ? `<div class="sp-stat"><span>毒伤</span><b>${Math.round(s.poison)}/s</b></div>` : ''}
      ${s.crit ? `<div class="sp-stat"><span>暴击</span><b>${Math.round(s.crit * 100)}%</b></div>` : ''}`;
    const sell = Math.floor(t.invested * AB.CFG.SELL_RATE);
    let action = '';
    if (!t.branchKey && t.level < 3) {
      const up = t.def.upgrades[t.level - 1];
      const cost = game.price(up.cost);
      const poor = game.coins < cost;
      action = `<button class="btn btn-primary" data-act="upgrade" data-cost="${cost}" ${poor ? 'disabled' : ''}>升级 Lv.${t.level + 1} <small><svg><use href="#i-coin"/></svg>${cost}</small></button>`;
    } else if (!t.branchKey) {
      action = `<button class="btn btn-glass" disabled>已满级 · 选择分支</button>`;
    } else {
      action = `<button class="btn btn-glass" disabled>终极形态</button>`;
    }
    action += `<button class="btn btn-glass sell" data-act="sell">出售 <small>+${sell}</small></button>`;
    E['sp-actions'].innerHTML = action;
    if (t.level >= 3 && !t.branchKey) {
      const mk = (key, br) => {
        const cost = game.price(br.cost);
        const poor = game.coins < cost;
        return `<button class="branch-btn" data-branch="${key}" data-cost="${cost}" ${poor ? 'disabled' : ''}>
          <b>${br.name}</b><span>${br.desc}</span>
          <div class="b-cost"><svg><use href="#i-coin"/></svg>${cost}</div></button>`;
      };
      E['sp-branches'].classList.remove('hidden');
      E['sp-branches'].innerHTML = mk('A', t.def.branchA) + mk('B', t.def.branchB);
    } else {
      E['sp-branches'].classList.add('hidden');
      E['sp-branches'].innerHTML = '';
    }
  };

  /* ================= game events ================= */
  UI.onEvent = function (type, data) {
    const game = UI.game;
    switch (type) {
      case 'hint': UI.hint(data.text); break;
      case 'toast': UI.toast(data.text, data.type); break;
      case 'banner': UI.banner(data.title, data.sub, data.color); break;
      case 'waveStart':
        if (!data.boss) {
          const label = data.wave.elite ? '精英波次' : '第 ' + data.index + ' 波';
          UI.banner(label, `${data.index} / ${data.total === 999 ? '∞' : data.total}`, '#9fe6ff', true);
        }
        UI.previewSig = '';
        break;
      case 'waveClear':
        UI.toast(`第 ${data.index} 波清空 · +${data.bonus} 星能币`, 'gold');
        break;
      case 'boss':
        UI.banner(data.def.name, '章节首领降临', '#ff8a8a');
        break;
      case 'coreHit':
        E['hud-lives'].animate([{ transform: 'scale(1.25)', color: '#ff5f6d' }, { transform: 'scale(1)' }], { duration: 300 });
        break;
      case 'heroDown':
        UI.toast('指挥官倒下 · 12 秒后复活', 'red');
        break;
      case 'ultReady':
        UI.toast('指挥官大招已就绪', 'gold');
        break;
      case 'build': case 'upgrade': case 'branch': case 'sell':
        UI.previewSig = '';
        if (UI.game) UI.sync(UI.game);
        break;
      case 'selectBuild':
        if (UI.game) UI.sync(UI.game);
        break;
      case 'selectTower':
        if (UI.game) UI.sync(UI.game);
        break;
      case 'deselect':
        UI.hidePanel();
        break;
      case 'finish':
        UI.result = data;
        break;
      case 'end':
        UI.showResult(data);
        break;
      case 'buff':
        if (UI.game && UI.game.selected) UI.panelSig = '';
        break;
    }
  };

  /* ================= interactions ================= */
  UI.toggleSound = function () {
    const on = !AB.Save.setting('sound');
    AB.Save.setting('sound', on);
    AB.Audio.setSound(on);
    if (on) AB.Audio.sfx('click');
    UI.updateToolButtons();
    UI.toast(on ? '音效已开启' : '音效已关闭');
  };
  UI.toggleMusic = function () {
    const on = !AB.Save.setting('music');
    AB.Save.setting('music', on);
    AB.Audio.setMusic(on);
    if (on) UI.app.setMenuTheme(UI.app.menuTheme, true);
    UI.updateToolButtons();
    UI.toast(on ? '音乐已开启' : '音乐已关闭');
  };
  UI.updateToolButtons = function () {
    $('btn-sound').classList.toggle('off', !AB.Save.setting('sound'));
    $('btn-music').classList.toggle('off', !AB.Save.setting('music'));
    $('btn-tg-sound').classList.toggle('active', AB.Save.setting('sound'));
    $('btn-tg-music').classList.toggle('active', AB.Save.setting('music'));
    $('btn-tg-shake').classList.toggle('active', AB.Save.setting('shake'));
  };

  UI.toggleSpeed = function () {
    if (!UI.game) return;
    UI.game.speed = UI.game.speed === 1 ? 2 : 1;
    UI.sync(UI.game);
    AB.Audio.sfx('click');
  };

  UI.useUlt = function () {
    const g = UI.game;
    if (!g) return;
    if (g.ultAiming) { g.ultAiming = false; UI.toast('已取消瞄准'); return; }
    const r = g.useUlt();
    if (r === 'aim') UI.hint('点击地面，召唤苍穹火雨');
  };

  UI.openPause = function () {
    if (!UI.game || UI.game.phase === 'won' || UI.game.phase === 'lost') return;
    UI.game.paused = true;
    E['overlay-pause'].classList.remove('hidden');
    setText(E['pause-sub'], UI.game.waveActive ? `第 ${UI.game.waveIndex} 波进行中` : `第 ${UI.game.waveIndex + 1} 波将在 ${Math.ceil(UI.game.prepTimer)} 秒后到来`);
    UI.updateToolButtons();
  };
  UI.closePause = function (keepPaused) {
    E['overlay-pause'].classList.add('hidden');
    if (UI.game && !keepPaused) UI.game.paused = false;
  };

  UI.showResult = function (r) {
    if (!r) return;
    UI.result = r;
    E['overlay-result'].classList.remove('hidden');
    const panel = E['overlay-result'].querySelector('.panel');
    panel.classList.toggle('lose', !r.win);
    const endless = r.mode === 'endless';
    const daily = r.mode === 'daily';
    setText(E['result-kicker'], r.win ? (endless ? 'ENDLESS' : 'VICTORY') : 'DEFEAT');
    setText(E['result-title'], r.win ? (endless ? `无尽试炼 · ${r.wave} 波` : daily ? '每日挑战完成' : '防线守住了')
      : (endless ? `试炼终止 · ${r.wave} 波` : '核心失守'));
    setText(E['result-sub'], `星穹核心 ${r.lives} / ${r.maxLives} · 击杀 ${r.kills}`);
    setText(E['reward-cores'], (r.cores >= 0 ? '+' : '') + r.cores);
    setText(E['reward-kills'], r.kills);
    setText(E['reward-waves'], r.wave + (endless ? '' : '/' + r.waves));
    const stars = E['result-stars'].querySelectorAll('.rstar');
    stars.forEach(s => s.classList.remove('on'));
    if (r.win) {
      stars.forEach((s, i) => {
        if (i < r.stars) {
          setTimeout(() => { s.classList.add('on'); AB.Audio.sfx('star'); }, 350 + i * 260);
        }
      });
    }
    const nextBtn = $('btn-next');
    const canNext = r.win && r.mode === 'campaign' && r.levelId < 30 && AB.Save.isUnlocked(r.levelId + 1);
    nextBtn.classList.toggle('hidden', !canNext);
    setText($('btn-retry'), r.win ? '再战' : '重试');
    if (r.win) AB.Audio.stopMusic();
    UI.updateToolButtons();
  };

  UI.hideResult = function () {
    E['overlay-result'].classList.add('hidden');
    E['result-stars'].querySelectorAll('.rstar').forEach(s => s.classList.remove('on'));
  };

  UI.share = async function () {
    const r = UI.result;
    if (!r) return;
    const text = r.mode === 'endless'
      ? `我在《星穹防线》无尽试炼撑到了第 ${r.wave} 波，来挑战我！`
      : `我在《星穹防线》守住了「${r.levelName}」，拿下 ${r.stars} 星！`;
    const url = location.href.split('?')[0];
    const mode = await AB.Platform.share(text, url);
    if (mode === 'copy') UI.toast('战报已复制，去粘给好友吧', 'gold');
    else if (mode === 'fail') UI.toast('长按页面地址复制分享');
  };

  UI.hint = function (text) {
    if (!text || !E['hint-toast']) return;
    clearTimeout(UI._hintT);
    E['hint-toast'].textContent = text;
    E['hint-toast'].classList.add('show');
    UI._hintT = setTimeout(() => E['hint-toast'].classList.remove('show'), 4200);
  };
  UI.banner = function (title, sub, color, small) {
    const el = E['combo-toast'];
    if (!el) return;
    el.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
    el.style.color = color || '#9fe6ff';
    el.style.fontSize = small ? '18px' : '24px';
    el.classList.add('show');
    clearTimeout(UI._bannerT);
    UI._bannerT = setTimeout(() => el.classList.remove('show'), 1500);
  };
  UI.toast = function (text, type) {
    if (!text || !E['toast-wrap']) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = text;
    E['toast-wrap'].appendChild(el);
    if (E['toast-wrap'].children.length > 4) E['toast-wrap'].firstChild.remove();
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity .3s';
      setTimeout(() => el.remove(), 320);
    }, 1900);
  };

  UI.startDaily = function () {
    const day = AB.Save.dailySeed();
    const d = AB.Gen.daily(day);
    AB.Audio.sfx('click');
    UI.app.startLevel(d.levelId, 'daily', d.mods, day);
  };
  UI.startEndless = function () {
    AB.Audio.sfx('click');
    UI.app.startLevel(100, 'endless', [], (Date.now() ^ 0x9e3779b9) >>> 0);
  };

  UI.setGame = function (g) { UI.game = g; };
  UI.isShowingGame = function () { return !E['game-ui'].classList.contains('hidden'); };

  AB.UI = UI;
})(window.AB);
