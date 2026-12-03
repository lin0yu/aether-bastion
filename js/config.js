/* 星穹防线 — 数据与平衡配置 */
(function (AB) {
  const U = AB.U;

  AB.CFG = {
    W: 900, H: 1260,
    COLS: 10, ROWS: 14, CELL: 90,
    LIVES: 20,
    WAVE_PREP: 12,
    WAVE_GAP: 11,
    SELL_RATE: 0.75,
    MAX_PARTICLES: 420,
  };

  AB.CHAPTERS = [
    { id: 0, name: '锈铁荒原', en: 'RUSTWIND WASTE', theme: 'desert', color: '#ffb070', accent: '#ff8a3d',
      desc: '能源枯竭的废土。第一道防线，从这里开始。',
      mods: '基础战场 · 无额外修正' },
    { id: 1, name: '永冬冰原', en: 'ETERNAL FROST', theme: 'ice', color: '#8fe6ff', accent: '#4fc9ff',
      desc: '冰层下的裂隙正在扩张，寒风会冻结你的炮塔。',
      mods: '极寒 · 周期性冻结一座防御塔' },
    { id: 2, name: '熔核裂谷', en: 'MAGMA RIFT', theme: 'lava', color: '#ff8a5c', accent: '#ff5f3d',
      desc: '熔岩为王座加冕。在这里，火焰既是武器也是陷阱。',
      mods: '熔核 · 敌人死亡后留下灼烧地面' },
    { id: 3, name: '赛博矩阵', en: 'CYBER MATRIX', theme: 'cyber', color: '#5ff0ff', accent: '#b86bff',
      desc: '数据构成的堡垒。隐形、干扰与空袭将成为常态。',
      mods: '矩阵 · 隐形单位需冰塔或指挥官显形' },
    { id: 4, name: '星穹虚空', en: 'ASTRAL VOID', theme: 'void', color: '#b48cff', accent: '#7f5bff',
      desc: '世界尽头的浮空城。守住它，或者被虚空吞没。',
      mods: '虚空 · 敌人会吞噬、闪烁与召唤' },
  ];

  /* ---------------- 防御塔 ---------------- */
  const T = (o) => o;
  AB.TOWERS = [
    T({
      id: 'pulse', name: '脉冲哨塔', en: 'PULSE', role: '单体 / 对空', cost: 70,
      color: '#66b6ff', dmgType: 'physical', air: true, kind: 'bullet',
      icon: [0, 0], sprite: [0, 1],
      desc: '廉价高速的电磁单体炮，可攻击空中单位。',
      stats: { dmg: 12, range: 190, rate: 0.55 },
      upgrades: [
        { cost: 55, stats: { dmg: 19, range: 200, rate: 0.48 } },
        { cost: 95, stats: { dmg: 30, range: 210, rate: 0.42 } },
      ],
      branchA: { name: '加特林堡垒', cost: 165, kind: 'gatling', sprite: [0, 2],
        desc: '连续射击时攻速叠加，最高 +70%。',
        stats: { dmg: 17, range: 205, rate: 0.145, rampMax: 0.7 } },
      branchB: { name: '狙击轨道炮', cost: 190, kind: 'railgun', sprite: [0, 3],
        desc: '超远射程；40% 暴击造成 2.5 倍伤害。',
        stats: { dmg: 95, range: 470, rate: 1.55, crit: 0.4, critMul: 2.5 } },
    }),
    T({
      id: 'mortar', name: '熔炉火炮', en: 'MORTAR', role: '范围 / 地面', cost: 110,
      color: '#ff9a4d', dmgType: 'fire', air: false, kind: 'mortar',
      icon: [1, 0], sprite: [1, 1],
      desc: '抛射高爆弹，对落点周围造成溅射伤害。',
      stats: { dmg: 34, range: 235, rate: 1.8, aoe: 58 },
      upgrades: [
        { cost: 70, stats: { dmg: 52, range: 245, rate: 1.7, aoe: 62 } },
        { cost: 120, stats: { dmg: 78, range: 255, rate: 1.55, aoe: 68 } },
      ],
      branchA: { name: '天火迫击炮', cost: 195, kind: 'hellfire', sprite: [1, 2],
        desc: '超大范围火海，落点持续灼烧 4 秒。',
        stats: { dmg: 88, range: 275, rate: 1.5, aoe: 98, burn: 18, burnDur: 4 } },
      branchB: { name: '震荡重炮', cost: 205, kind: 'shockwave', sprite: [1, 3],
        desc: '冲击波击退敌人并眩晕 0.9 秒。',
        stats: { dmg: 125, range: 260, rate: 1.7, aoe: 82, stun: 0.9, knock: 28 } },
    }),
    T({
      id: 'frost', name: '霜晶棱塔', en: 'FROST', role: '减速 / 控场', cost: 90,
      color: '#8fe6ff', dmgType: 'ice', air: true, kind: 'frost',
      icon: [2, 0], sprite: [2, 1],
      desc: '释放霜环，减速范围内敌人；可显形隐形单位。',
      stats: { dmg: 9, range: 160, rate: 1.25, aoe: 68, slow: 0.35, slowDur: 2.2 },
      upgrades: [
        { cost: 55, stats: { dmg: 14, range: 170, rate: 1.15, aoe: 72, slow: 0.42, slowDur: 2.4 } },
        { cost: 100, stats: { dmg: 22, range: 180, rate: 1.0, aoe: 78, slow: 0.5, slowDur: 2.6 } },
      ],
      branchA: { name: '极寒冰锥塔', cost: 180, kind: 'icespike', sprite: [2, 2],
        desc: '对减速目标造成 2.2 倍冰锥伤害。',
        stats: { dmg: 48, range: 190, rate: 0.85, aoe: 62, slow: 0.42, slowDur: 2.2, bonusSlowed: 2.2 } },
      branchB: { name: '绝对零度信标', cost: 200, kind: 'absolutezero', sprite: [2, 3],
        desc: '周期冻结大范围敌人 1.4 秒，并破除隐形。',
        stats: { dmg: 16, range: 205, rate: 1.6, aoe: 92, slow: 0.55, slowDur: 2.8, freezeEvery: 5.5, freezeDur: 1.4, reveal: true } },
    }),
    T({
      id: 'tesla', name: '磁暴线圈', en: 'TESLA', role: '连锁 / 对空', cost: 120,
      color: '#b98cff', dmgType: 'lightning', air: true, kind: 'tesla',
      icon: [3, 0], sprite: [3, 1],
      desc: '电弧在敌人间跳跃，克制重甲与飞行单位。',
      stats: { dmg: 20, range: 175, rate: 1.15, chain: 3, chainRange: 115 },
      upgrades: [
        { cost: 65, stats: { dmg: 31, range: 185, rate: 1.05, chain: 4, chainRange: 120 } },
        { cost: 115, stats: { dmg: 46, range: 195, rate: 0.95, chain: 5, chainRange: 125 } },
      ],
      branchA: { name: '高压雷云塔', cost: 205, kind: 'storm', sprite: [3, 2],
        desc: '连锁 7 个目标，命中后使其受到伤害 +20%。',
        stats: { dmg: 58, range: 210, rate: 0.85, chain: 7, chainRange: 145, shock: 0.2, shockDur: 3 } },
      branchB: { name: '电磁脉冲塔', cost: 220, kind: 'emp', sprite: [3, 3],
        desc: '周期性 EMP：瘫痪机械、削除护盾并眩晕。',
        stats: { dmg: 42, range: 205, rate: 0.8, chain: 4, chainRange: 130, empEvery: 4.5, empDur: 1.8 } },
    }),
    T({
      id: 'poison', name: '蚀毒喷塔', en: 'VENOM', role: '持续 / 破甲', cost: 100,
      color: '#9cff6e', dmgType: 'poison', air: false, kind: 'poison',
      icon: [4, 0], sprite: [4, 1],
      desc: '喷吐强酸，毒伤无视护甲并持续腐蚀。',
      stats: { dmg: 7, range: 165, rate: 1.3, poison: 9, poisonDur: 3.2 },
      upgrades: [
        { cost: 60, stats: { dmg: 11, range: 175, rate: 1.2, poison: 15, poisonDur: 3.4 } },
        { cost: 110, stats: { dmg: 17, range: 185, rate: 1.1, poison: 24, poisonDur: 3.6 } },
      ],
      branchA: { name: '酸液沼泽塔', cost: 190, kind: 'acid', sprite: [4, 2],
        desc: '在地面留下强酸池，每秒造成最大生命 3% 伤害。',
        stats: { dmg: 14, range: 195, rate: 1.7, poison: 30, poisonDur: 3.5, poolDps: 0.03, poolDur: 4.5, poolRadius: 62 } },
      branchB: { name: '瘟疫孢子塔', cost: 200, kind: 'plague', sprite: [4, 3],
        desc: '中毒目标死亡时，将毒素传染给周围敌人。',
        stats: { dmg: 22, range: 190, rate: 1.05, poison: 34, poisonDur: 3.8, spread: true } },
    }),
    T({
      id: 'arcane', name: '星穹奥术塔', en: 'ARCANE', role: '真伤 / 增益', cost: 130,
      color: '#ffcf6a', dmgType: 'arcane', air: true, kind: 'arcane',
      icon: [5, 0], sprite: [5, 1],
      desc: '无视护甲的真实伤害射线，可为相连塔供能。',
      stats: { dmg: 26, range: 210, rate: 1.05 },
      upgrades: [
        { cost: 70, stats: { dmg: 40, range: 220, rate: 0.95 } },
        { cost: 120, stats: { dmg: 62, range: 230, rate: 0.85 } },
      ],
      branchA: { name: '虚空棱镜', cost: 220, kind: 'prism', sprite: [5, 2],
        desc: '锁定单一目标，连续命中伤害指数递增。',
        stats: { dmg: 34, range: 250, rate: 0.5, ramp: 0.1, rampMax: 2.4 } },
      branchB: { name: '能源中继塔', cost: 205, kind: 'relay', sprite: [5, 3],
        desc: '为相邻防御塔提供 +25% 攻速、+15% 射程，并强化共振。',
        stats: { dmg: 14, range: 240, rate: 1.2, supportRate: 0.25, supportRange: 0.15 } },
    }),
  ];
  AB.TOWER_MAP = {};
  AB.TOWERS.forEach(t => AB.TOWER_MAP[t.id] = t);

  /* ---------------- 敌人 ---------------- */
  const E = (id, name, o) => Object.assign({
    id, name, hp: 100, speed: 60, armor: 0, reward: 10, size: 36, pts: 1,
    traits: [], sprite: [0, 0], chapter: 0, scale: 1,
  }, o);

  AB.ENEMIES = {
    scout: E('scout', '荒原斥候', { hp: 55, speed: 64, reward: 8, size: 34, pts: 1, sprite: [0, 0], chapter: 0, desc: '轻甲炮灰，数量众多。' }),
    biker: E('biker', '废土摩托手', { hp: 50, speed: 112, reward: 9, size: 40, pts: 1.1, traits: ['swift'], sprite: [1, 0], chapter: 0, desc: '高速冲线，容易漏怪。' }),
    shield: E('shield', '重装盾卫', { hp: 190, speed: 44, armor: 14, reward: 15, size: 46, pts: 2.6, traits: ['heavy'], sprite: [2, 0], chapter: 0, desc: '高护甲，正面减伤。' }),
    sapper: E('sapper', '自爆工程兵', { hp: 90, speed: 72, reward: 12, size: 38, pts: 1.8, sprite: [3, 0], chapter: 0, ability: 'sapper', desc: '死亡时爆炸，瘫痪附近防御塔。' }),
    drone: E('drone', '侦察无人机', { hp: 60, speed: 80, reward: 10, size: 32, pts: 1.4, traits: ['flying'], sprite: [4, 0], chapter: 0, desc: '飞行单位，走空中捷径。' }),
    worm: E('worm', '沙暴掘地虫', { hp: 240, speed: 48, armor: 8, reward: 18, size: 50, pts: 2.8, sprite: [5, 0], chapter: 0, ability: 'burrow', desc: '周期性钻地，免疫伤害。' }),

    wolf: E('wolf', '极地雪狼', { hp: 95, speed: 122, reward: 11, size: 38, pts: 1.3, traits: ['swift'], slowRes: 0.35, sprite: [0, 1], chapter: 1, desc: '迅捷，且抗减速。' }),
    golem: E('golem', '冰霜巨像', { hp: 540, speed: 30, armor: 26, reward: 26, size: 58, pts: 4.2, traits: ['heavy'], sprite: [1, 1], chapter: 1, desc: '超高血量，缓步推进。' }),
    wyvern: E('wyvern', '寒风翼龙', { hp: 300, speed: 58, reward: 24, size: 50, pts: 3.2, traits: ['flying'], sprite: [2, 1], chapter: 1, desc: '飞行，血量较高。' }),
    splitter: E('splitter', '冰晶分裂体', { hp: 180, speed: 54, reward: 16, size: 44, pts: 2.4, sprite: [3, 1], chapter: 1, ability: 'split', desc: '死亡后分裂为两只小型冰晶。' }),
    lava: E('lava', '熔岩爬行者', { hp: 110, speed: 70, reward: 10, size: 34, pts: 1.3, sprite: [4, 1], chapter: 2, ability: 'deathBurn', desc: '死亡后留下灼烧地面。' }),
    obsidian: E('obsidian', '黑曜石重锤手', { hp: 680, speed: 33, armor: 34, reward: 32, size: 56, pts: 4.6, traits: ['heavy'], sprite: [5, 1], chapter: 2, desc: '极高护甲，免疫击退。' }),

    moth: E('moth', '炽焰飞蛾', { hp: 170, speed: 74, reward: 20, size: 38, pts: 2.4, traits: ['flying'], sprite: [0, 2], chapter: 2, ability: 'heal', desc: '持续治疗周围敌人。' }),
    shaman: E('shaman', '炎魔萨满', { hp: 220, speed: 50, reward: 22, size: 40, pts: 2.6, sprite: [1, 2], chapter: 2, ability: 'shieldAllies', desc: '周期为友军套上护盾。' }),
    stealth: E('stealth', '电磁隐形者', { hp: 150, speed: 112, reward: 18, size: 38, pts: 2.2, traits: ['swift', 'void'], sprite: [2, 2], chapter: 3, ability: 'stealth', desc: '隐形前进，需冰塔或指挥官显形。' }),
    mech: E('mech', '合金机甲兵', { hp: 640, speed: 42, armor: 28, reward: 32, size: 52, pts: 4.4, traits: ['heavy'], sprite: [3, 2], chapter: 3, ability: 'shieldRegen', desc: '可再生能量护盾。' }),
    bomber: E('bomber', '磁轨轰炸艇', { hp: 900, speed: 38, reward: 45, size: 56, pts: 5.4, traits: ['flying', 'heavy'], sprite: [4, 2], chapter: 3, desc: '高血量空中堡垒。' }),
    hacker: E('hacker', '黑客干扰车', { hp: 320, speed: 56, reward: 28, size: 42, pts: 3.2, sprite: [5, 2], chapter: 3, ability: 'hacker', desc: '周期瘫痪路径旁最近的防御塔。' }),

    stalker: E('stalker', '虚空潜行者', { hp: 280, speed: 108, reward: 24, size: 40, pts: 2.8, traits: ['swift', 'void'], sprite: [0, 3], chapter: 4, ability: 'blink', desc: '短距离闪烁跳跃。' }),
    devourer: E('devourer', '裂隙吞噬者', { hp: 540, speed: 44, reward: 32, size: 50, pts: 3.8, traits: ['void'], sprite: [1, 3], chapter: 4, ability: 'devour', desc: '吞噬低血量小怪恢复并变大。' }),
    orb: E('orb', '暗影浮游炮', { hp: 380, speed: 48, reward: 28, size: 42, pts: 3.4, traits: ['flying', 'void'], sprite: [2, 3], chapter: 4, ability: 'orbShield', desc: '飞行，自带能量护盾。' }),
    inquisitor: E('inquisitor', '虚空审判官', { hp: 1150, speed: 35, armor: 38, reward: 50, size: 58, pts: 6, traits: ['heavy', 'void'], sprite: [3, 3], chapter: 4, desc: '重甲精英，极高血量。' }),
    priest: E('priest', '星蚀祭司', { hp: 660, speed: 42, reward: 44, size: 46, pts: 5, traits: ['void'], sprite: [4, 3], chapter: 4, ability: 'summon', desc: '周期召唤虚空幼体。' }),
    siege: E('siege', '终末破城锤', { hp: 2300, speed: 27, armor: 44, reward: 70, size: 62, pts: 8, traits: ['heavy', 'void'], sprite: [5, 3], chapter: 4, ability: 'siege', desc: '直接消耗 5 点基地生命。' }),
  };
  AB.ENEMY_LIST = Object.keys(AB.ENEMIES);

  AB.RES_BY_TRAIT = {
    heavy: { physical: 0.78, fire: 1.0, ice: 1.0, lightning: 1.25, poison: 1.3, arcane: 1.25 },
    flying: { physical: 1.15, fire: 0.7, ice: 1.0, lightning: 1.15, poison: 0.7, arcane: 1.0 },
    swift: { physical: 0.95, fire: 1.1, ice: 1.2, lightning: 1.0, poison: 1.0, arcane: 1.0 },
    void: { physical: 1.1, fire: 0.75, ice: 0.9, lightning: 1.0, poison: 0.75, arcane: 1.15 },
  };
  AB.resFor = (def) => {
    const base = { physical: 1, fire: 1, ice: 1, lightning: 1, poison: 1, arcane: 1 };
    (def.traits || []).forEach(t => {
      const r = AB.RES_BY_TRAIT[t];
      if (r) for (const k in r) base[k] *= r[k];
    });
    return base;
  };
  AB.DMG_TYPE_CN = { physical: '物理', fire: '火焰', ice: '冰霜', lightning: '雷电', poison: '蚀毒', arcane: '星穹', true: '真实' };
  AB.TRAIT_CN = { heavy: '重甲', flying: '飞行', swift: '疾速', void: '虚空' };

  /* ---------------- Boss ---------------- */
  AB.BOSSES = {
    scorpion: { id: 'scorpion', name: '钢铁巨蝎·沙皇', hp: 5200, speed: 34, armor: 42, reward: 260, size: 170, traits: ['heavy'], sprite: [0, 0], chapter: 0,
      color: '#ff9a4d', ability: 'sandstorm', desc: '沙暴压制射程，尾针瘫痪炮塔。' },
    dragon: { id: 'dragon', name: '永冬冰龙·弗罗斯特', hp: 7600, speed: 42, armor: 18, reward: 340, size: 180, traits: ['flying'], sprite: [1, 0], chapter: 1,
      color: '#8fe6ff', ability: 'freeze', desc: '周期冰封一片防御塔。' },
    ignis: { id: 'ignis', name: '熔核领主·伊格尼斯', hp: 18000, speed: 30, armor: 40, reward: 460, size: 190, traits: ['heavy'], sprite: [2, 0], chapter: 2,
      color: '#ff6a4d', ability: 'enrage', desc: '半血狂暴并召唤熔岩爬行者。' },
    mothership: { id: 'mothership', name: '矩阵母舰·欧米茄', hp: 30000, speed: 34, armor: 26, reward: 600, size: 200, traits: ['flying', 'heavy'], sprite: [0, 1], chapter: 3,
      color: '#5ff0ff', ability: 'dropships', desc: '能量护盾与空投机甲。' },
    weaver: { id: 'weaver', name: '虚空织梦者·零号裂隙', hp: 48000, speed: 38, armor: 30, reward: 900, size: 210, traits: ['void', 'heavy'], sprite: [1, 1], chapter: 4,
      color: '#b48cff', ability: 'dream', desc: '闪烁、分裂真假身，终焉之战。' },
  };
  AB.BOSS_BY_LEVEL = { 6: 'scorpion', 12: 'dragon', 18: 'ignis', 24: 'mothership', 30: 'weaver' };

  /* ---------------- 指挥官 ---------------- */
  AB.HEROES = [
    { id: 'raine', name: '铁卫·雷恩', short: '铁卫', en: 'VANGUARD', atlas: [0, 0], ultIcon: [0, 1],
      color: '#6fb8ff', hp: 1600, dmg: 42, range: 88, rate: 1.0, block: 3, air: false,
      passive: '周围物理塔攻速 +15%', ult: '神盾壁垒', ultDesc: '6 秒无敌并嘲讽，落地震晕敌人',
      ultType: 'shield', ultCd: 26, unlock: 1, dmgType: 'physical' },
    { id: 'lia', name: '炽翼·莉亚', short: '炽翼', en: 'PYRO', atlas: [1, 0], ultIcon: [1, 1],
      color: '#ff9a4d', hp: 1050, dmg: 38, range: 225, rate: 0.62, block: 1, air: true,
      passive: '周围火/毒塔伤害 +20%', ult: '苍穹火雨', ultDesc: '指定区域降下 5 秒陨石火雨',
      ultType: 'rain', ultCd: 30, unlock: 6, dmgType: 'fire' },
    { id: 'selene', name: '极光·赛琳', short: '极光', en: 'AETHER', atlas: [2, 0], ultIcon: [1, 2],
      color: '#8fe6ff', hp: 1000, dmg: 24, range: 205, rate: 0.9, block: 1, air: true,
      passive: '周围冰/电塔射程 +20%', ult: '时空凝滞', ultDesc: '全屏减速 70%，敌人易伤 35%',
      ultType: 'time', ultCd: 32, unlock: 12, dmgType: 'ice', slow: 0.3, slowDur: 1.6 },
    { id: 'kai', name: '影刃·凯', short: '影刃', en: 'PHANTOM', atlas: [3, 0], ultIcon: [1, 3],
      color: '#b48cff', hp: 1150, dmg: 88, range: 112, rate: 0.8, block: 1, air: false,
      passive: '周围所有塔暴击率 +18%', ult: '虚空斩', ultDesc: '对最强敌人发动 5 段真实伤害斩击',
      ultType: 'slash', ultCd: 28, unlock: 18, dmgType: 'true', crit: 0.25 },
  ];
  AB.HERO_MAP = {};
  AB.HEROES.forEach(h => AB.HERO_MAP[h.id] = h);
  AB.HERO_UNLOCK_LEVEL = { raine: 1, lia: 6, selene: 12, kai: 18 };

  /* ---------------- 共振 ---------------- */
  AB.RESONANCE = {
    pulse: { name: '齐射矩阵', color: '#66b6ff', desc: '脉冲双塔攻速 +18%' },
    superconduct: { name: '超导破甲', color: '#a9e8ff', desc: '冰+雷：敌人护甲 -40%' },
    detonate: { name: '爆燃剧毒', color: '#ff9a4d', desc: '火+毒：引爆剩余毒伤' },
    overload: { name: '能量过载', color: '#ffcf6a', desc: '奥术相连：射程 +20%，暴击 +15%' },
    thermal: { name: '热胀碎裂', color: '#ffb9a0', desc: '火+冰交替：1.5 倍真实伤害' },
  };

  /* ---------------- 星穹科技 ---------------- */
  AB.TECH = [
    { id: 'physical', name: '物理校准', color: '#9fc6ff', icon: [0, 0], desc: '所有物理伤害 +5%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'fire', name: '火焰过载', color: '#ff9a4d', icon: [1, 0], desc: '所有火焰伤害 +5%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'ice', name: '霜冻聚焦', color: '#8fe6ff', icon: [2, 0], desc: '冰霜伤害 +5%，减速 +2%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'lightning', name: '雷暴矩阵', color: '#b98cff', icon: [3, 0], desc: '雷电伤害 +5%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'poison', name: '剧毒催化', color: '#9cff6e', icon: [4, 0], desc: '蚀毒伤害 +5%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'arcane', name: '星穹共鸣', color: '#ffcf6a', icon: [5, 0], desc: '星穹伤害 +5%', max: 5, costs: [18, 32, 50, 75, 105] },
    { id: 'command', name: '指挥协议', color: '#ffd9a0', icon: [0, 1], desc: '指挥官伤害 +5%，大招冷却 -4%，开局星能币 +15', max: 5, costs: [20, 36, 55, 80, 110] },
  ];

  /* ---------------- 每日挑战词缀 ---------------- */
  AB.DAILY_MODS = [
    { id: 'hp_up', name: '裂隙强化', desc: '敌人生命 +20%', hp: 1.2 },
    { id: 'fast', name: '疾行裂隙', desc: '敌人移速 +15%', speed: 1.15 },
    { id: 'armor', name: '铁壁裂隙', desc: '敌人护甲 +12', armor: 12 },
    { id: 'rich', name: '星能涌动', desc: '开局星能币 +150', coins: 150 },
    { id: 'fragile', name: '过载核心', desc: '星穹核心生命 -4，但敌人生命 -10%', lives: -4, hp: 0.9 },
    { id: 'crit', name: '精准协议', desc: '所有防御塔暴击 +15%', crit: 0.15 },
    { id: 'cheap', name: '快速部署', desc: '建塔费用 -15%', cost: 0.85 },
    { id: 'slow_ult', name: '超频指挥', desc: '指挥官大招冷却 -25%', ultCd: 0.75 },
  ];

  /* ---------------- 关卡 ---------------- */
  const L = (id, ch, name, o) => Object.assign({
    id, ch, name, waves: 7, pool: [], hpMul: 1, start: 300, lives: 20,
    paths: [], hazard: null, boost: [], tip: '',
  }, o);

  AB.LEVELS = [
    // 第一章 · 锈铁荒原
    L(1, 0, '荒原哨站', {
      waves: 6, start: 280, hpMul: 0.92, pool: ['scout', 'biker', 'drone'],
      paths: [[[5, -1], [5, 3], [2, 3], [2, 8], [7, 8], [7, 11], [5, 11], [5, 13.2]]],
      boost: [{ type: 'range', cells: [[6, 6], [1, 10]] }],
      tip: '点击下方防御塔，再点亮起的地面光圈建造。',
    }),
    L(2, 0, '断桥峡谷', {
      waves: 7, start: 290, hpMul: 0.98, pool: ['scout', 'biker', 'shield'],
      paths: [[[1, -1], [1, 4], [8, 4], [8, 7], [2, 7], [2, 10], [8, 10], [8, 12.5], [5, 12.5], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.28, 0.52] },
      boost: [{ type: 'damage', cells: [[4, 2], [6, 9]] }],
      tip: '窄口是溅射塔的黄金位置。',
    }),
    L(3, 0, '废车坟场', {
      waves: 7, start: 310, hpMul: 1.04, pool: ['scout', 'drone', 'shield', 'sapper'],
      paths: [
        [[-1, 2], [2, 2], [2, 6], [5, 6], [5, 13.2]],
        [[10, 2], [7, 2], [7, 6], [5, 6], [5, 13.2]],
      ],
      hazard: { type: 'burn', at: [0.42, 0.62] },
      tip: '双入口：在汇合点前布置范围塔收益最高。',
    }),
    L(4, 0, '石油管道', {
      waves: 8, start: 320, hpMul: 1.1, pool: ['scout', 'biker', 'sapper', 'drone', 'shield'],
      paths: [[[-1, 2], [7, 2], [7, 5], [2, 5], [2, 9], [8, 9], [8, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.18, 0.36, 0.55] },
      boost: [{ type: 'damage', cells: [[4, 7], [6, 10]] }],
      tip: '飞行单位会无视路径直冲核心，别忘了对空。',
    }),
    L(5, 0, '流沙谷地', {
      waves: 8, start: 330, hpMul: 1.14, pool: ['scout', 'biker', 'shield', 'worm', 'drone'],
      paths: [[[5, -1], [5, 2], [2, 2], [2, 7], [7, 7], [7, 11], [3, 11], [3, 12.3], [5, 12.3], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.16, 0.34, 0.7] },
      boost: [{ type: 'range', cells: [[4, 4], [5, 9]] }],
      tip: '减速区能让敌人在火力网里停留更久。',
    }),
    L(6, 0, '沙皇巢穴', {
      waves: 9, start: 360, hpMul: 1.2, pool: ['scout', 'biker', 'shield', 'drone', 'worm', 'sapper'],
      boss: 'scorpion',
      paths: [
        [[-1, 1], [2, 1], [2, 6], [4, 6], [4, 9], [5, 9], [5, 13.2]],
        [[10, 1], [7, 1], [7, 6], [5, 6], [5, 9], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.35, 0.58] },
      boost: [{ type: 'range', cells: [[3, 4], [6, 4]] }, { type: 'damage', cells: [[3, 11], [6, 11]] }],
      tip: 'BOSS 会瘫痪防御塔，留好星能币随时补塔。',
    }),

    // 第二章 · 永冬冰原
    L(7, 1, '冰封前哨', {
      waves: 8, start: 330, hpMul: 1.28, pool: ['wolf', 'scout', 'drone', 'splitter'],
      paths: [[[3, -1], [3, 4], [7, 4], [7, 7], [2, 7], [2, 11], [8, 11], [8, 12.6], [5, 12.6], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.24, 0.46] },
      boost: [{ type: 'range', cells: [[5, 5], [4, 9]] }],
      tip: '冰原的敌人更快，霜晶塔是核心。',
    }),
    L(8, 1, '冰川裂谷', {
      waves: 8, start: 340, hpMul: 1.34, pool: ['wolf', 'wyvern', 'drone', 'golem'],
      paths: [[[1, -1], [1, 5], [4, 5], [4, 9], [8, 9], [8, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.3, 0.62] },
      boost: [{ type: 'damage', cells: [[6, 3], [2, 11]] }],
      tip: '裂谷上空是飞行单位的捷径。',
    }),
    L(9, 1, '冻土矿坑', {
      waves: 9, start: 350, hpMul: 1.4, pool: ['golem', 'splitter', 'wolf', 'shield'],
      paths: [[[2, -1], [2, 3], [7, 3], [7, 8], [2, 8], [2, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.2, 0.44, 0.68] },
      boost: [{ type: 'range', cells: [[4, 5], [4, 10]] }],
      tip: '熔炉火炮的地面火海能有效清理分裂体。',
    }),
    L(10, 1, '极光祭坛', {
      waves: 9, start: 365, hpMul: 1.46, pool: ['wolf', 'golem', 'wyvern', 'splitter', 'drone'],
      paths: [[[1, -1], [1, 3], [5, 3], [5, 7], [8, 7], [8, 11], [3, 11], [3, 12.3], [5, 12.3], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.18, 0.38, 0.6] },
      boost: [{ type: 'damage', cells: [[4, 5], [6, 9]] }],
      tip: '尝试把冰塔与雷塔相邻，触发超导破甲。',
    }),
    L(11, 1, '暴雪栈道', {
      waves: 10, start: 375, hpMul: 1.52, pool: ['wolf', 'golem', 'wyvern', 'splitter', 'shield'],
      paths: [[[-1, 2], [8, 2], [8, 6], [1, 6], [1, 10], [7, 10], [7, 12.4], [5, 12.4], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.22, 0.5, 0.74] },
      boost: [{ type: 'range', cells: [[4, 4], [3, 8]] }],
      tip: '暴风雪会冻结最远的塔，注意火力分布。',
    }),
    L(12, 1, '永冬龙脊', {
      waves: 10, start: 400, hpMul: 1.6, pool: ['wolf', 'golem', 'wyvern', 'splitter', 'shield', 'drone'],
      boss: 'dragon',
      paths: [
        [[2, -1], [2, 5], [5, 5], [5, 9], [5, 13.2]],
        [[8, -1], [8, 5], [5, 5], [5, 9], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.4, 0.62] },
      boost: [{ type: 'damage', cells: [[3, 7], [7, 7]] }],
      tip: '冰龙全程飞行，请准备充足的对空火力。',
    }),

    // 第三章 · 熔核裂谷
    L(13, 2, '火山口外围', {
      waves: 9, start: 370, hpMul: 1.62, pool: ['lava', 'biker', 'shaman', 'wolf'],
      paths: [[[5, -1], [5, 2], [2, 2], [2, 7], [7, 7], [7, 10], [3, 10], [3, 12.3], [5, 12.3], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.26, 0.5, 0.72] },
      boost: [{ type: 'range', cells: [[4, 4], [5, 9]] }],
      tip: '熔岩爬行者死亡会留下灼烧地面。',
    }),
    L(14, 2, '黑曜石桥', {
      waves: 9, start: 380, hpMul: 1.7, pool: ['obsidian', 'lava', 'shaman', 'moth'],
      paths: [[[-1, 3], [3, 3], [3, 6], [6, 6], [6, 9], [9, 9], [9, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.3, 0.56] },
      boost: [{ type: 'damage', cells: [[4, 4], [7, 7]] }],
      tip: '黑曜石重锤手护甲极高，用蚀毒或磁暴破甲。',
    }),
    L(15, 2, '炼狱熔炉', {
      waves: 10, start: 390, hpMul: 1.78, pool: ['lava', 'moth', 'obsidian', 'shield', 'shaman'],
      paths: [[[1, -1], [1, 4], [8, 4], [8, 8], [1, 8], [1, 11], [5, 11], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.2, 0.42, 0.64] },
      boost: [{ type: 'range', cells: [[4, 6], [4, 9]] }],
      tip: '优先点杀炽焰飞蛾，它会持续治疗敌人。',
    }),
    L(16, 2, '硫磺矿洞', {
      waves: 10, start: 400, hpMul: 1.86, pool: ['lava', 'shaman', 'moth', 'obsidian', 'biker'],
      paths: [
        [[-1, 3], [3, 3], [3, 7], [5, 7], [5, 10], [5, 13.2]],
        [[10, 3], [6, 3], [6, 7], [5, 7], [5, 10], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.35, 0.6] },
      boost: [{ type: 'damage', cells: [[2, 9], [7, 9]] }],
      tip: '火 + 毒相邻，可触发爆燃剧毒。',
    }),
    L(17, 2, '焦土祭台', {
      waves: 10, start: 410, hpMul: 1.94, pool: ['obsidian', 'lava', 'shaman', 'moth', 'golem'],
      paths: [[[5, -1], [5, 2], [2, 2], [2, 6], [8, 6], [8, 10], [2, 10], [2, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.28, 0.52, 0.76] },
      boost: [{ type: 'range', cells: [[4, 4], [6, 8]] }],
      tip: '指挥官的大招是救场关键，别让它空转。',
    }),
    L(18, 2, '熔核王座', {
      waves: 11, start: 440, hpMul: 2.02, pool: ['lava', 'obsidian', 'shaman', 'moth', 'golem'],
      boss: 'ignis',
      paths: [
        [[5, -1], [5, 5], [5, 13.2]],
        [[-1, 3], [3, 3], [3, 8], [5, 8], [5, 13.2]],
      ],
      hazard: { type: 'burn', at: [0.3, 0.55, 0.78] },
      boost: [{ type: 'damage', cells: [[3, 5], [7, 5]] }],
      tip: '熔核领主半血会狂暴并召唤小怪。',
    }),

    // 第四章 · 赛博矩阵
    L(19, 3, '霓虹高架', {
      waves: 10, start: 410, hpMul: 2.02, pool: ['stealth', 'hacker', 'drone', 'mech'],
      paths: [[[-1, 2], [8, 2], [8, 5], [2, 5], [2, 9], [8, 9], [8, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.24, 0.48, 0.72] },
      boost: [{ type: 'range', cells: [[4, 4], [5, 10]] }],
      tip: '隐形单位需要冰塔或指挥官靠近才能锁定。',
    }),
    L(20, 3, '数据枢纽', {
      waves: 10, start: 420, hpMul: 2.12, pool: ['mech', 'splitter', 'hacker', 'stealth', 'drone'],
      paths: [[[1, -1], [1, 3], [4, 3], [4, 6], [8, 6], [8, 9], [2, 9], [2, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.26, 0.5, 0.74] },
      boost: [{ type: 'damage', cells: [[4, 4], [6, 7]] }],
      tip: '合金机甲会再生护盾，集中火力快速击破。',
    }),
    L(21, 3, '停机坪', {
      waves: 11, start: 430, hpMul: 2.2, pool: ['bomber', 'drone', 'wyvern', 'mech'],
      paths: [
        [[-1, 2], [4, 2], [4, 6], [5, 6], [5, 13.2]],
        [[10, 2], [6, 2], [6, 6], [5, 6], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.4, 0.65] },
      boost: [{ type: 'range', cells: [[2, 9], [7, 9]] }],
      tip: '本关飞行单位占比极高，优先对空。',
    }),
    L(22, 3, '防火墙通道', {
      waves: 11, start: 440, hpMul: 2.3, pool: ['drone', 'stealth', 'hacker', 'mech', 'bomber'],
      paths: [[[2, -1], [2, 3], [7, 3], [7, 6], [2, 6], [2, 9], [7, 9], [7, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.22, 0.46, 0.7] },
      boost: [{ type: 'damage', cells: [[4, 4], [4, 10]] }],
      tip: '黑客会瘫痪最近的塔，狙击塔可远程点杀。',
    }),
    L(23, 3, '量子实验室', {
      waves: 11, start: 450, hpMul: 2.4, pool: ['drone', 'wyvern', 'stealth', 'hacker', 'mech', 'bomber'],
      paths: [[[1, -1], [1, 4], [4, 4], [4, 8], [8, 8], [8, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.3, 0.55, 0.78] },
      boost: [{ type: 'range', cells: [[6, 5], [2, 10]] }],
      tip: '传送出口附近提前布防，能打出最大化伤害。',
    }),
    L(24, 3, '矩阵核心', {
      waves: 12, start: 480, hpMul: 2.5, pool: ['mech', 'bomber', 'hacker', 'stealth', 'wyvern', 'splitter'],
      boss: 'mothership',
      paths: [
        [[-1, 2], [3, 2], [3, 6], [5, 6], [5, 13.2]],
        [[10, 2], [7, 2], [7, 6], [5, 6], [5, 13.2]],
        [[5, -1], [5, 3], [5, 6], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.35, 0.58] },
      boost: [{ type: 'damage', cells: [[4, 8], [3, 4], [7, 4]] }],
      tip: '母舰会空投机甲，保留范围火力清理空投。',
    }),

    // 第五章 · 星穹虚空
    L(25, 4, '裂隙边缘', {
      waves: 11, start: 450, hpMul: 2.5, pool: ['biker', 'drone', 'lava', 'stealth', 'stalker', 'devourer', 'orb', 'priest'],
      paths: [[[-1, 4], [3, 4], [3, 7], [8, 7], [8, 10], [2, 10], [2, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'speed', at: [0.22, 0.5, 0.76] },
      boost: [{ type: 'range', cells: [[4, 5], [5, 9]] }],
      tip: '虚空单位会闪烁、吞噬与召唤，控制比纯输出更重要。',
    }),
    L(26, 4, '暗影回廊', {
      waves: 12, start: 460, hpMul: 2.62, pool: ['wolf', 'drone', 'lava', 'stalker', 'devourer', 'orb', 'inquisitor', 'priest'],
      paths: [[[1, -1], [1, 3], [8, 3], [8, 6], [1, 6], [1, 9], [8, 9], [8, 12], [5, 12], [5, 13.2]]],
      hazard: { type: 'burn', at: [0.2, 0.44, 0.68, 0.86] },
      boost: [{ type: 'damage', cells: [[4, 4], [5, 10]] }],
      tip: '狙击轨道炮适合点杀正在吞噬的裂隙吞噬者。',
    }),
    L(27, 4, '星蚀观测站', {
      waves: 12, start: 470, hpMul: 2.74, pool: ['biker', 'drone', 'wyvern', 'stalker', 'orb', 'priest', 'inquisitor'],
      paths: [[[5, -1], [5, 2], [8, 5], [5, 8], [2, 5], [2, 9], [5, 12], [5, 13.2]]],
      hazard: { type: 'slow', at: [0.18, 0.4, 0.64] },
      boost: [{ type: 'range', cells: [[4, 6], [6, 6]] }],
      tip: '星蚀祭司会召唤虚空幼体，优先集火本体。',
    }),
    L(28, 4, '坍缩星门', {
      waves: 13, start: 480, hpMul: 2.86, pool: ['biker', 'drone', 'lava', 'stalker', 'devourer', 'orb', 'priest', 'inquisitor', 'siege'],
      paths: [
        [[-1, 2], [3, 2], [3, 6], [5, 6], [5, 9], [5, 13.2]],
        [[10, 2], [7, 2], [7, 6], [5, 6], [5, 9], [5, 13.2]],
        [[5, -1], [5, 3], [5, 6], [5, 13.2]],
      ],
      hazard: { type: 'speed', at: [0.3, 0.55, 0.78] },
      boost: [{ type: 'damage', cells: [[3, 4], [7, 4], [4, 10]] }],
      tip: '三路汇流，能源中继塔能同时强化整片阵地。',
    }),
    L(29, 4, '终末防线', {
      waves: 14, start: 500, hpMul: 3.0, pool: ['biker', 'drone', 'wolf', 'stalker', 'devourer', 'orb', 'priest', 'inquisitor', 'siege'],
      paths: [
        [[-1, 2], [2, 2], [2, 7], [5, 7], [5, 13.2]],
        [[10, 2], [8, 2], [8, 7], [5, 7], [5, 13.2]],
        [[5, -1], [5, 4], [5, 7], [5, 13.2]],
      ],
      hazard: { type: 'burn', at: [0.26, 0.48, 0.7] },
      boost: [{ type: 'range', cells: [[3, 4], [7, 4], [4, 10]] }],
      tip: '终末破城锤会直接消耗 5 点核心生命，务必拦截。',
    }),
    L(30, 4, '星穹终焉', {
      waves: 15, start: 560, hpMul: 3.2, pool: ['biker', 'drone', 'wolf', 'lava', 'stalker', 'devourer', 'orb', 'priest', 'inquisitor', 'mech', 'siege'],
      boss: 'weaver', lives: 18,
      paths: [
        [[-1, 3], [3, 3], [3, 8], [5, 8], [5, 13.2]],
        [[10, 3], [7, 3], [7, 8], [5, 8], [5, 13.2]],
        [[5, -1], [5, 4], [5, 8], [5, 13.2]],
      ],
      hazard: { type: 'slow', at: [0.3, 0.52, 0.74] },
      boost: [{ type: 'damage', cells: [[3, 5], [7, 5], [4, 10], [6, 10]] }],
      tip: '最终决战：全图共振、指挥官大招与核心护盾缺一不可。',
    }),
  ];
  AB.LEVEL_MAP = {};
  AB.LEVELS.forEach(l => AB.LEVEL_MAP[l.id] = l);

  /* ---------------- 波次生成 ---------------- */
  AB.Gen = {
    waves(level, mode, seed) {
      const rng = U.mulberry32(seed >>> 0);
      const out = [];
      const total = mode === 'endless' ? 999 : level.waves;
      const endless = mode === 'endless';
      for (let i = 0; i < total; i++) {
        const isBoss = !endless && level.boss && i === level.waves - 1;
        const endlessBoss = endless && (i + 1) % 10 === 0;
        const lvBudget = level.id === 100 ? 4 : level.id * 1.5;
        const budget = (8 + i * 4.6 + lvBudget) * (endless ? 1 + i * 0.06 : 1);
        const wave = {
          index: i, groups: [], boss: isBoss || endlessBoss, elite: false,
          hpMul: level.hpMul * (0.62 + i * 0.075) * (endless ? 1 + i * 0.10 : 1),
          speedMul: 1 + i * 0.004,
          preview: [], label: isBoss ? 'BOSS' : '',
        };
        let left = budget;
        const pool = level.pool.slice();
        if (isBoss) {
          wave.groups.push({ type: level.boss, count: 1, gap: 1, delay: 0.8, path: 0, boss: true });
        } else if (endlessBoss) {
          const bossIds = Object.keys(AB.BOSSES);
          const bid = bossIds[(Math.floor(i / 10)) % bossIds.length];
          wave.groups.push({ type: bid, count: 1, gap: 1, delay: 0.8, path: 0, boss: true });
          left *= 0.7;
        }
        const escortDelay = (isBoss || endlessBoss) ? 5.5 : 0;
        const groupCount = Math.min(4, 1 + Math.floor(i / 2));
        let guard = 0;
        const paths = level.paths.length;
        const maxPts = 1.85 + i * 0.55;
        let lastType = '';
        for (let g = 0; g < groupCount && left > 2 && guard < 12; g++) {
          guard++;
          let affordable = pool.filter(id => AB.ENEMIES[id] && AB.ENEMIES[id].pts <= Math.min(maxPts, left + 0.5));
          if (!affordable.length) {
            const byPts = pool.filter(id => AB.ENEMIES[id]).sort((a, b) => AB.ENEMIES[a].pts - AB.ENEMIES[b].pts);
            if (byPts.length && AB.ENEMIES[byPts[0]].pts <= left + 0.5) {
              const minPts = AB.ENEMIES[byPts[0]].pts;
              affordable = byPts.filter(id => AB.ENEMIES[id].pts <= minPts + 0.9);
            }
          }
          if (!affordable.length) break;
          if (affordable.length > 1) affordable = affordable.filter(id => id !== lastType);
          if (!affordable.length) affordable = pool.filter(id => AB.ENEMIES[id]);
          // prefer heavier units in later waves, but keep support units rare
          affordable.sort((a, b) => (rng() < 0.5 ? 1 : -1) * (AB.ENEMIES[a].pts - AB.ENEMIES[b].pts));
          const id = affordable[Math.floor(rng() * Math.min(affordable.length, 3))];
          lastType = id;
          const def = AB.ENEMIES[id];
          const support = ['shieldAllies', 'heal', 'summon', 'hacker'].includes(def.ability);
          const maxCount = support ? 4 : def.pts >= 5 ? 3 : def.pts >= 3 ? 8 : 14;
          let want = Math.max(1, Math.min(maxCount, Math.ceil((left * (0.45 + rng() * 0.35)) / def.pts)));
          const gap = def.pts >= 4 ? 1.35 + rng() * 0.5 : 0.55 + rng() * 0.4;
          wave.groups.push({
            type: id, count: want, gap, delay: escortDelay + 0.4 + g * (1.8 + rng() * 1.2),
            path: paths > 1 ? (g % paths) : 0,
          });
          left -= want * def.pts;
        }
        if (!wave.groups.length) {
          const id = pool[0];
          wave.groups.push({ type: id, count: 4, gap: 0.7, delay: 0, path: 0 });
        }
        // elite mark on final wave of non-boss levels
        if (!isBoss && !endless && i === level.waves - 1 && level.waves >= 6) {
          wave.elite = true;
          const eliteId = pool[pool.length - 1];
          wave.groups.push({ type: eliteId, count: 2, gap: 2.2, delay: 2, path: 0, elite: true });
        }
        // preview
        const counts = {};
        wave.groups.forEach(g => { if (!g.boss) counts[g.type] = (counts[g.type] || 0) + g.count; });
        wave.preview = Object.keys(counts).map(t => ({ type: t, count: counts[t] }));
        wave.preview.sort((a, b) => AB.ENEMIES[b.type].pts - AB.ENEMIES[a.type].pts);
        out.push(wave);
      }
      return out;
    },

    daily(daySeed) {
      const rng = U.mulberry32(daySeed);
      const levelPool = [3, 5, 8, 10, 14, 16, 20, 23, 26, 28];
      const level = levelPool[Math.floor(rng() * levelPool.length)];
      const mods = U.shuffle(AB.DAILY_MODS, rng).slice(0, 2);
      return { levelId: level, mods, seed: daySeed };
    },
  };

  AB.ENDLESS_LEVEL = Object.assign({}, AB.LEVEL_MAP[10]);
  AB.ENDLESS_LEVEL.id = 100;
  AB.ENDLESS_LEVEL.ch = 4;
  AB.ENDLESS_LEVEL.name = '无尽试炼';
  AB.ENDLESS_LEVEL.waves = 999;
  AB.ENDLESS_LEVEL.boss = '';
  AB.ENDLESS_LEVEL.hpMul = 0.9;
  AB.ENDLESS_LEVEL.pool = ['scout', 'biker', 'shield', 'drone', 'wolf', 'golem', 'lava', 'obsidian', 'mech', 'bomber', 'stalker', 'inquisitor', 'siege'];
  AB.ENDLESS_LEVEL.paths = [[[1, -1], [1, 4], [4, 4], [4, 8], [8, 8], [8, 12], [5, 12], [5, 13.2]]];
  AB.ENDLESS_LEVEL.hazard = { type: 'slow', at: [0.3, 0.6] };
  AB.ENDLESS_LEVEL.boost = [{ type: 'range', cells: [[6, 6], [3, 10]] }];

})(window.AB);
