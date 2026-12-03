/* 星穹防线 — 资源加载与精灵绘制 */
(function (AB) {
  const A = {
    img: {},
    ok: {},
    total: 0,
    loaded: 0,
    failed: [],
    tintCache: new Map(),
  };

  const V = '?v=11';
  A.MANIFEST = {
    units: { src: 'assets/atlas/units.webp' + V, cell: 256, cols: 6, rows: 4 },
    enemies: { src: 'assets/atlas/enemies.webp' + V, cell: 256, cols: 6, rows: 4 },
    bosses: { src: 'assets/atlas/bosses.webp' + V, cell: 320, cols: 3, rows: 2 },
    icons: { src: 'assets/atlas/icons.webp' + V, cell: 192, cols: 6, rows: 5 },
    vfx: { src: 'assets/atlas/vfx.webp' + V, cell: 224, cols: 5, rows: 4 },
    desert: { src: 'assets/bg/desert.jpg' + V },
    ice: { src: 'assets/bg/ice.jpg' + V },
    lava: { src: 'assets/bg/lava.jpg' + V },
    cyber: { src: 'assets/bg/cyber.jpg' + V },
    void: { src: 'assets/bg/void.jpg' + V },
  };

  A.load = function (onProgress) {
    const names = Object.keys(A.MANIFEST);
    A.total = names.length;
    A.loaded = 0;
    return Promise.all(names.map(name => new Promise(resolve => {
      const im = new Image();
      im.onload = () => {
        A.img[name] = im; A.ok[name] = true; A.loaded++;
        onProgress && onProgress(A.loaded / A.total, name);
        resolve(true);
      };
      im.onerror = () => {
        A.ok[name] = false; A.failed.push(name); A.loaded++;
        onProgress && onProgress(A.loaded / A.total, name);
        resolve(false);
      };
      im.src = A.MANIFEST[name].src;
    }))).then(() => A);
  };

  A.get = name => A.ok[name] ? A.img[name] : null;

  A.sprite = function (ctx, name, col, row, x, y, w, h, opt) {
    const im = A.img[name];
    if (!im) return false;
    const m = A.MANIFEST[name];
    const cell = m.cell;
    const sx = col * cell, sy = row * cell;
    const o = opt || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.blend) ctx.globalCompositeOperation = o.blend;
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    if (o.flip) ctx.scale(-1, 1);
    if (o.scale && o.scale !== 1) ctx.scale(o.scale, o.scale);
    ctx.drawImage(im, sx, sy, cell, cell, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  };

  // draw raw from any image region
  A.raw = function (ctx, name, x, y, w, h, opt) {
    const im = A.img[name];
    if (!im) return false;
    const o = opt || {};
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.blend) ctx.globalCompositeOperation = o.blend;
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  };

  A.bg = function (name) { return A.ok[name] ? A.img[name] : null; };

  A.drawBg = function (ctx, name, W, H, scale, ox, oy, alpha) {
    const im = A.img[name];
    if (!im) return;
    const ir = im.width / im.height;
    const vr = W / H;
    let dw, dh;
    if (ir > vr) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; }
    dw *= scale || 1; dh *= scale || 1;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    ctx.drawImage(im, (W - dw) / 2 + (ox || 0), (H - dh) / 2 + (oy || 0), dw, dh);
    ctx.restore();
  };

  A.tint = function (name, col, row, color) {
    const key = `${name}_${col}_${row}_${color}`;
    if (A.tintCache.has(key)) return A.tintCache.get(key);
    const im = A.img[name];
    if (!im) return null;
    const m = A.MANIFEST[name];
    const c = document.createElement('canvas');
    c.width = c.height = m.cell;
    const g = c.getContext('2d');
    g.drawImage(im, col * m.cell, row * m.cell, m.cell, m.cell, 0, 0, m.cell, m.cell);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = color;
    g.fillRect(0, 0, m.cell, m.cell);
    A.tintCache.set(key, c);
    return c;
  };

  A.drawTint = function (ctx, name, col, row, x, y, w, h, color, alpha) {
    const c = A.tint(name, col, row, color);
    if (!c) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(c, x - w / 2, y - h / 2, w, h);
    ctx.restore();
  };

  A.urlCache = new Map();
  A.spriteURL = function (name, col, row) {
    const key = name + '_' + col + '_' + row;
    if (A.urlCache.has(key)) return A.urlCache.get(key);
    const im = A.img[name];
    if (!im) return '';
    const m = A.MANIFEST[name];
    const c = document.createElement('canvas');
    c.width = c.height = m.cell;
    const g = c.getContext('2d');
    g.drawImage(im, col * m.cell, row * m.cell, m.cell, m.cell, 0, 0, m.cell, m.cell);
    const url = c.toDataURL('image/png');
    A.urlCache.set(key, url);
    return url;
  };

  AB.Assets = A;
})(window.AB);
