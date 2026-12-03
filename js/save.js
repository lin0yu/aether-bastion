/* 星穹防线 — 本地存档 / 局外成长 */
(function (AB) {
  const U = AB.U;
  const KEY = 'aether_bastion_save_v1';
  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${U.pad(d.getMonth() + 1)}-${U.pad(d.getDate())}`;
  };
  const dayNumber = () => Math.floor(Date.now() / 86400000);

  const DEF = () => ({
    v: 1,
    stars: {},
    cores: 0,
    tech: {},
    hero: 'raine',
    bestEndless: 0,
    endlessRuns: 0,
    daily: { date: '', done: false, best: 0, streak: 0, day: 0 },
    settings: { sound: true, music: true, shake: true },
    tutorial: {},
    kills: 0,
    runs: 0,
    createdAt: Date.now(),
  });

  const Save = {
    data: DEF(),
    load() {
      const d = U.storageGet(KEY, null);
      if (d && typeof d === 'object') {
        this.data = Object.assign(DEF(), d);
        this.data.settings = Object.assign(DEF().settings, d.settings || {});
        this.data.daily = Object.assign(DEF().daily, d.daily || {});
        this.data.tech = d.tech || {};
        this.data.stars = d.stars || {};
        this.data.tutorial = d.tutorial || {};
      } else {
        this.data = DEF();
      }
      // daily reset
      const today = todayKey();
      if (this.data.daily.date !== today) {
        const prev = this.data.daily.date;
        const prevDay = this.data.daily.day || 0;
        const cont = prevDay && (dayNumber() - prevDay) === 1;
        this.data.daily = {
          date: today, done: false, best: 0,
          streak: cont ? this.data.daily.streak : 0,
          day: dayNumber(),
        };
      }
      this.save();
      return this.data;
    },
    save() {
      U.storageSet(KEY, this.data);
    },
    starsOf(id) { return this.data.stars[id] || 0; },
    setStars(id, n) {
      if (n > (this.data.stars[id] || 0)) {
        this.data.stars[id] = n;
        this.save();
        return true;
      }
      return false;
    },
    totalStars() {
      let n = 0;
      for (const k in this.data.stars) n += this.data.stars[k];
      return n;
    },
    chapterStars(ch) {
      let n = 0;
      AB.LEVELS.filter(l => l.ch === ch).forEach(l => n += this.starsOf(l.id));
      return n;
    },
    chapterCleared(ch) {
      const ls = AB.LEVELS.filter(l => l.ch === ch);
      return ls.length > 0 && ls.every(l => this.starsOf(l.id) > 0);
    },
    isUnlocked(id) {
      if (id <= 1) return true;
      if (id === 100) return this.starsOf(3) > 0 || this.data.bestEndless > 0;
      return this.starsOf(id - 1) > 0;
    },
    maxCleared() {
      let m = 0;
      AB.LEVELS.forEach(l => { if (this.starsOf(l.id) > 0) m = Math.max(m, l.id); });
      return m;
    },
    addCores(n) { this.data.cores = Math.max(0, (this.data.cores || 0) + n); this.save(); },
    spendCores(n) {
      if (this.data.cores < n) return false;
      this.data.cores -= n; this.save(); return true;
    },
    techLevel(id) { return this.data.tech[id] || 0; },
    techCost(id) {
      const t = AB.TECH.find(x => x.id === id);
      const lv = this.techLevel(id);
      if (!t || lv >= t.max) return null;
      return t.costs[lv];
    },
    buyTech(id) {
      const cost = this.techCost(id);
      if (cost == null) return 'max';
      if (this.data.cores < cost) return 'poor';
      this.data.cores -= cost;
      this.data.tech[id] = this.techLevel(id) + 1;
      this.save();
      return 'ok';
    },
    unlockedHeroes() {
      return AB.HEROES.filter(h => this.maxCleared() >= h.unlock || h.unlock <= 1).map(h => h.id);
    },
    heroUnlocked(id) {
      const h = AB.HERO_MAP[id];
      return !!h && (h.unlock <= 1 || this.maxCleared() >= h.unlock);
    },
    setHero(id) {
      if (this.heroUnlocked(id)) { this.data.hero = id; this.save(); return true; }
      return false;
    },
    setting(k, v) {
      if (v === undefined) return this.data.settings[k];
      this.data.settings[k] = v; this.save(); return v;
    },
    markTutorial(id) {
      this.data.tutorial[id] = true; this.save();
    },
    seenTutorial(id) { return !!this.data.tutorial[id]; },
    recordRun(kills, won) {
      this.data.runs++;
      this.data.kills += kills;
      this.save();
    },
    recordEndless(wave) {
      this.data.endlessRuns++;
      if (wave > this.data.bestEndless) this.data.bestEndless = wave;
      this.save();
    },
    isDailyToday() { return this.data.daily.done && this.data.daily.date === todayKey(); },
    recordDaily(score) {
      const d = this.data.daily;
      const wasDone = d.done;
      d.done = true;
      d.best = Math.max(d.best, score);
      if (!wasDone) d.streak = (d.streak || 0) + 1;
      d.date = todayKey();
      d.day = dayNumber();
      this.save();
      return d.streak;
    },
    dailySeed() { return U.hashStr('AETHER-DAILY-' + todayKey()); },
    reset() { this.data = DEF(); this.save(); },
  };

  AB.Save = Save;
})(window.AB);
