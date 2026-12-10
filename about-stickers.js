/* Peelable stickers on the back of the About card.
   Drag the middle of a sticker to move / throw it; drag near its edge or corner to peel it back. */
(function () {
  var overlay = document.getElementById('about'), flip = document.getElementById('about-flip'), cv = document.getElementById('about-stickers');
  if (!overlay || !flip || !cv) return;
  var back = cv.parentNode, ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  var M = 80;                       // canvas reaches this many css px outside the card on every side
  var CW = 0, CH = 0, cardW = 0, cardH = 0, ready = false, raf = 0, swallow = 0, held = null;

  // fx, fy: centre as a fraction of the card; w: width as a fraction of the card width; rot: resting tilt in degrees
  var DEFS = [
    { src: 'about-stickers/tea.png',       wide: { fx: .12, fy: .22, w: .14 }, narrow: { fx: .18, fy: .10, w: .22 }, rot: -4 },
    { src: 'about-stickers/card.png',      wide: { fx: .87, fy: .24, w: .18 }, narrow: { fx: .80, fy: .09, w: .27 }, rot: 6 },
    { src: 'about-stickers/tv.png',        wide: { fx: .13, fy: .78, w: .17 }, narrow: { fx: .20, fy: .91, w: .25 }, rot: -6 },
    { src: 'about-stickers/pinterest.png', wide: { fx: .88, fy: .79, w: .12 }, narrow: { fx: .82, fy: .92, w: .18 }, rot: -5 }
  ];
  var stickers = DEFS.map(function (d) {
    var s = { d: d, rot: d.rot, rest: d.rot, vrot: 0, vx: 0, vy: 0, x: 0, y: 0, fx: 0, fy: 0, mode: null, peel: 0, p0: null, p1: null, relP1: null, down: false, ready: false, dirty: true, img: new Image(), sc: 1 };
    s.img.onload = function () { prep(s); layout(true); kick(); };
    s.img.src = d.src;
    return s;
  });

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function prep(s) {
    var w = s.img.naturalWidth, h = s.img.naturalHeight;
    s.w = w; s.h = h;
    s.S = mk(w, h); s.S.getContext('2d').drawImage(s.img, 0, 0);
    s.B = mk(w, h); var b = s.B.getContext('2d'); b.drawImage(s.img, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fff'; b.fillRect(0, 0, w, h);
    s.alpha = b.getImageData(0, 0, w, h).data;
    s.back = mk(w, h); var k = s.back.getContext('2d'); k.drawImage(s.B, 0, 0); k.globalCompositeOperation = 'source-in';
    var g = k.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4f1ea'); g.addColorStop(1, '#dedad0'); k.fillStyle = g; k.fillRect(0, 0, w, h);
    k.globalCompositeOperation = 'source-atop'; k.globalAlpha = .5;
    for (var i = 0; i < 700; i++) { k.fillStyle = Math.random() < .5 ? 'rgba(120,110,95,.18)' : 'rgba(255,255,255,.25)'; k.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); }
    s.F = mk(w, h); s.T = mk(w, h); s.K = mk(w, h); s.Fl = mk(w, h);
    s.ready = true;
  }

  function layout(first) {
    var r = back.getBoundingClientRect(); // layout size (ignores the 3D turn only roughly, so use offset sizes)
    cardW = back.offsetWidth; cardH = back.offsetHeight;
    if (!cardW) return;
    var cw = cardW + M * 2, ch = cardH + M * 2;
    if (cw !== CW || ch !== CH) { CW = cw; CH = ch; cv.width = CW * dpr; cv.height = CH * dpr; cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; cv.style.left = -M + 'px'; cv.style.top = -M + 'px'; }
    var narrow = cardW < 560;
    stickers.forEach(function (s) {
      if (!s.ready) return;
      var p = narrow ? s.d.narrow : s.d.wide;
      s.sc = (p.w * cardW) / s.w;
      if (first || s.fx === 0) { s.fx = p.fx; s.fy = p.fy; }
      s.x = M + s.fx * cardW; s.y = M + s.fy * cardH; clampIn(s); s.dirty = true;
    });
  }
  window.addEventListener('resize', function () { layout(false); kick(); });

  function baseM(s) { return new DOMMatrix().translate(s.x, s.y).rotate(s.rot).scale(s.sc).translate(-s.w / 2, -s.h / 2); }
  function toLocal(s, px, py) { var p = baseM(s).inverse().transformPoint(new DOMPoint(px, py)); return { x: p.x, y: p.y }; }
  function alphaAt(s, l) { var x = l.x | 0, y = l.y | 0; if (l.x < 0 || l.y < 0 || x >= s.w || y >= s.h) return 0; return s.alpha[(y * s.w + x) * 4 + 3]; }

  function clampIn(s) { // keep the whole sticker inside the card
    var a = Math.abs(s.rot) * Math.PI / 180, hw = s.sc * (s.w * Math.cos(a) + s.h * Math.sin(a)) / 2, hh = s.sc * (s.w * Math.sin(a) + s.h * Math.cos(a)) / 2, hit = false;
    var x0 = M + hw, x1 = M + cardW - hw, y0 = M + hh, y1 = M + cardH - hh;
    if (s.x < x0) { s.x = x0; hit = 'x'; } else if (s.x > x1) { s.x = x1; hit = 'x'; }
    if (s.y < y0) { s.y = y0; hit = hit || 'y'; } else if (s.y > y1) { s.y = y1; hit = hit || 'y'; }
    return hit;
  }

  function finish(s) { // gloss: a soft streak that slides with the tilt and position
    var w = s.w, h = s.h, f = s.F.getContext('2d'); f.clearRect(0, 0, w, h); f.drawImage(s.S, 0, 0);
    var t = s.T.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, w, h);
    var shine = (s.x / CW) * .8 + Math.max(-1, Math.min(1, s.rot / 14)) * .35;
    var cx = shine * w * 1.6 - w * .3, g = t.createLinearGradient(cx - w * .25, 0, cx + w * .05, h * .9);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,255,255,.34)'); g.addColorStop(.55, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    t.fillStyle = g; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'destination-in'; t.drawImage(s.B, 0, 0);
    f.drawImage(s.T, 0, 0);
  }

  function drawSticker(s) {
    finish(s);
    var w = s.w, h = s.h, Mx0 = baseM(s), toDev = new DOMMatrix().scale(dpr).multiply(Mx0);
    var P0 = s.p0, P1 = s.p1, peeling = P0 && P1 && s.peel > 0.001;
    if (!peeling) {
      ctx.save(); ctx.setTransform(toDev); ctx.shadowColor = 'rgba(40,30,20,.32)'; ctx.shadowBlur = 16 * dpr; ctx.shadowOffsetY = 5 * dpr; ctx.drawImage(s.F, 0, 0); ctx.restore(); return;
    }
    var dx = P1.x - P0.x, dy = P1.y - P0.y, L = Math.hypot(dx, dy) || 1, nx = dx / L, ny = dy / L, mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2;
    var big = Math.max(w, h) * 3, tx = -ny, ty = nx;
    function poly(side) {
      var a = { x: mx + tx * big, y: my + ty * big }, b = { x: mx - tx * big, y: my - ty * big }, c = { x: b.x + nx * big * side, y: b.y + ny * big * side }, d = { x: a.x + nx * big * side, y: a.y + ny * big * side };
      var p = new Path2D(); p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); p.lineTo(c.x, c.y); p.lineTo(d.x, d.y); p.closePath(); return p;
    }
    var kc = s.K.getContext('2d'); kc.clearRect(0, 0, w, h); kc.save(); kc.clip(poly(1)); kc.drawImage(s.F, 0, 0); kc.restore();
    ctx.save(); ctx.setTransform(toDev); ctx.shadowColor = 'rgba(40,30,20,.3)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetY = 5 * dpr; ctx.drawImage(s.K, 0, 0); ctx.restore();
    var fc = s.Fl.getContext('2d'); fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, w, h); fc.save(); fc.clip(poly(-1)); fc.drawImage(s.back, 0, 0); fc.restore();
    fc.globalCompositeOperation = 'source-atop';
    var gl = fc.createLinearGradient(mx, my, mx - nx * Math.min(w, h) * .5, my - ny * Math.min(w, h) * .5);
    gl.addColorStop(0, 'rgba(0,0,0,.28)'); gl.addColorStop(.12, 'rgba(255,255,255,.45)'); gl.addColorStop(1, 'rgba(0,0,0,.1)');
    fc.fillStyle = gl; fc.fillRect(0, 0, w, h);
    var R = new DOMMatrix([1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * (mx * nx + my * ny) * nx, 2 * (mx * nx + my * ny) * ny]);
    ctx.save(); ctx.setTransform(new DOMMatrix().scale(dpr).multiply(Mx0).multiply(R));
    ctx.shadowColor = 'rgba(30,20,10,.38)'; ctx.shadowBlur = 16 * dpr; ctx.drawImage(s.Fl, 0, 0); ctx.restore();
  }

  function step(s) { // returns true while the sticker is still moving
    var moving = false;
    if (!s.down) {
      if (Math.abs(s.vx) + Math.abs(s.vy) > .05) {
        s.x += s.vx; s.y += s.vy; s.vx *= .93; s.vy *= .93; moving = true;
        var ox = s.x, oy = s.y; clampIn(s);
        if (s.x !== ox) s.vx = -s.vx * .6; if (s.y !== oy) s.vy = -s.vy * .6;
        s.fx = (s.x - M) / cardW; s.fy = (s.y - M) / cardH;
      } else { s.vx = s.vy = 0; }
      if (Math.abs(s.rest - s.rot) > .03 || Math.abs(s.vrot) > .01) { s.vrot += (s.rest - s.rot) * .04; s.vrot *= .9; s.rot += s.vrot; moving = true; }
      if (s.mode === 'release') {
        s.peel *= .8; moving = true;
        if (s.peel < .002) { s.peel = 0; s.mode = null; s.p0 = s.p1 = null; }
        else s.p1 = { x: s.p0.x + (s.relP1.x - s.p0.x) * s.peel, y: s.p0.y + (s.relP1.y - s.p0.y) * s.peel };
      }
    } else moving = true;
    return moving;
  }

  function open() { return overlay.classList.contains('open') && flip.classList.contains('flipped'); }
  function loop() {
    raf = 0; if (!open() || !CW) return;
    var any = false; stickers.forEach(function (s) { if (s.ready && step(s)) { any = true; s.dirty = true; } });
    var need = any || stickers.some(function (s) { return s.dirty; });
    if (need) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save(); var rr = Math.min(cardW, cardH) * .0, x = M * dpr, y = M * dpr, w = cardW * dpr, h = cardH * dpr, r = 1.6 / 100 * cardW * dpr;
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); ctx.clip();
      stickers.forEach(function (s) { if (s.ready) { drawSticker(s); s.dirty = false; } });
      ctx.restore();
    }
    if (any) raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  // the card turns: wait for the turn to finish before the stickers react
  var timer = 0;
  function sync() { ready = false; clearTimeout(timer); timer = setTimeout(function () { ready = open(); if (ready) { layout(false); stickers.forEach(function (s) { s.dirty = true; }); kick(); } }, 950); if (open()) { layout(false); stickers.forEach(function (s) { s.dirty = true; }); kick(); } }
  new MutationObserver(sync).observe(flip, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['class'] });

  function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (CW / r.width), y: (e.clientY - r.top) * (CH / r.height) }; }
  function hit(p) {
    for (var i = stickers.length - 1; i >= 0; i--) { var s = stickers[i]; if (!s.ready) continue; var l = toLocal(s, p.x, p.y); if (alphaAt(s, l) > 20) return { s: s, l: l }; }
    return null;
  }

  document.addEventListener('pointerdown', function (e) {
    if (!ready || !open() || e.button > 0) return;
    var p = pos(e), h = hit(p); if (!h) return;
    var s = h.s; stickers.splice(stickers.indexOf(s), 1); stickers.push(s); // bring to front
    held = s; s.down = true; s.last = p; s.vx = s.vy = 0; swallow = 1;
    var dd = Math.min(s.w, s.h) * .2, near = false;
    for (var k = 0; k < 8; k++) { var an = k * Math.PI / 4; if (!alphaAt(s, { x: h.l.x + Math.cos(an) * dd, y: h.l.y + Math.sin(an) * dd })) { near = true; break; } }
    if (near) { s.mode = 'peel'; s.p0 = h.l; s.p1 = { x: h.l.x, y: h.l.y }; s.peel = 0; } else s.mode = 'drag';
    e.preventDefault(); kick();
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!ready || !open()) return;
    var p = pos(e);
    if (!held) { flip.style.cursor = hit(p) ? 'grab' : ''; return; }
    var s = held;
    if (s.mode === 'drag') {
      var dx = p.x - s.last.x, dy = p.y - s.last.y; s.x += dx; s.y += dy; s.vx = dx * .8; s.vy = dy * .8;
      s.rot = Math.max(-18, Math.min(18, s.rot + dx * .12)); clampIn(s); s.last = p; s.fx = (s.x - M) / cardW; s.fy = (s.y - M) / cardH;
    } else if (s.mode === 'peel') {
      var l = toLocal(s, p.x, p.y), ddx = l.x - s.p0.x, ddy = l.y - s.p0.y, d = Math.hypot(ddx, ddy), maxd = Math.min(s.w, s.h) * .9;
      if (d > maxd) { ddx *= maxd / d; ddy *= maxd / d; d = maxd; }
      s.p1 = { x: s.p0.x + ddx, y: s.p0.y + ddy }; s.peel = d > 2 ? 1 : 0;
    }
    flip.style.cursor = 'grabbing'; s.dirty = true; kick();
  });
  function up() {
    if (!held) return; var s = held; held = null; s.down = false; flip.style.cursor = '';
    if (s.mode === 'peel') { s.relP1 = s.p1; s.peel = 1; s.mode = 'release'; }
    setTimeout(function () { swallow = 0; }, 350); kick();
  }
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  // dragging a sticker must not flip the card back
  flip.addEventListener('click', function (e) { if (swallow) { e.stopImmediatePropagation(); e.stopPropagation(); swallow = 0; } }, true);
})();
