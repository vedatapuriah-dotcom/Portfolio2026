(function () {

  var BOOKS = {
    felt:  { ar: .78,  ring: true, strip: false, duplex: true,
      backs: ['#5b9bdc','#5b9bdc','#6a2fa0','#6a2fa0','#16130f','#16130f','#26259a','#5b9bdc','#efece6','#b99d78','#efece6','#efece6','#f07a12','#f07a12','#171b44'],  pages: ['p01','p02','p03','p04','p05','p06','p07','p08','p09','p10','p11','p12','p13','p14','p15'].map(function (p) { return 'book/pages/' + p + '.jpg?v=4'; }) },
    /* the storybook is printed on both sides of every leaf: leaf i = page 2i+1 (front) and page 2i+2 (back), so pages 2-3, 4-5 ... read as spreads */
    story: { ar: .707, ring: false, strip: false, duplex: true, backs: [],
      pages: ['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18'].map(function (p) { return 'book/story/s-' + p + '.jpg'; }) }
  };
  /* the viewer builds its own markup, so any page can use it: <button data-book="felt"> or data-book="story" */
  var viewer = document.createElement('div'); viewer.className = 'bv-viewer'; viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-modal', 'true'); viewer.setAttribute('aria-label', 'Book');
  viewer.innerHTML = '<button class="bv-close" type="button">close ×</button>' +
    '<button class="bv-nav bv-prev" type="button" aria-label="Previous page">←</button>' +
    '<button class="bv-nav bv-next" type="button" aria-label="Next page">→</button>' +
    '<div class="bv-stage bv-closed"><div class="bv-spine"></div><div class="bv-sheets"></div><div class="bv-rings"><i class="bv-rg"><b></b></i><i class="bv-rg"><b></b></i><i class="bv-rg"><b></b></i></div>' +
    '<div class="bv-hit bv-l" hidden></div><div class="bv-hit bv-r"></div></div><div class="bv-count"></div>';
  document.body.appendChild(viewer);
  var q = function (c) { return viewer.querySelector(c); };
  var stage = q('.bv-stage'), box = q('.bv-sheets'), prevB = q('.bv-prev'), nextB = q('.bv-next'), count = q('.bv-count');
  var hitL = q('.bv-l'), hitR = q('.bv-r'), rings = q('.bv-rings');
  var sheets = [], pos = 0, book = null, opener = null;

  function build(key) {
    book = BOOKS[key]; box.innerHTML = ''; sheets = []; pos = 0;
    stage.style.setProperty('--ar', book.ar); stage.classList.toggle('bv-story', key === 'story');
    rings.style.display = book.ring ? '' : 'none';
    /* sheet i shows page i on the right; its back is plain felt. One extra sheet is the back cover. */
    var n = book.pages.length, m = leaves(), last = maxPos();
    function mk(src, alt, cls) { var a = document.createElement('div'); a.className = 'bv-art' + (cls || ''); var im = new Image(); im.src = src; im.alt = alt; im.draggable = false; a.appendChild(im); return a; }
    for (var i = 0; i <= last; i++) {
      var s = document.createElement('div'); s.className = 'bv-sheet';
      var f = document.createElement('div'); f.className = 'bv-face bv-front';
      var b = document.createElement('div'); b.className = 'bv-face bv-back bv-felt-back';
      if (book.duplex) {
        if (i < m) { f.appendChild(mk(book.pages[2 * i], 'Page ' + (2 * i + 1), book.strip ? ' bv-artr' : ' bv-full')); if (book.pages[2 * i + 1]) b.appendChild(mk(book.pages[2 * i + 1], 'Page ' + (2 * i + 2), book.strip ? '' : ' bv-full')); }
        else f.className += ' bv-felt-back';
        /* the felt book keeps its black strip on the outer edge of each page, so the pages meet in the middle */
        if (book.strip && i < m) { var sf = document.createElement('div'); sf.className = 'bv-strip bv-felt-back bv-r'; f.appendChild(sf); var sb = document.createElement('div'); sb.className = 'bv-strip bv-felt-back'; b.appendChild(sb); }
        b.style.backgroundColor = '#16130f'; if (i === m) f.style.backgroundColor = '#16130f';
      } else {
        var art = document.createElement('div'); art.className = 'bv-art';
        if (i < n) { var im = new Image(); im.src = book.pages[i]; im.alt = 'Page ' + (i + 1); im.draggable = false; art.appendChild(im); f.appendChild(art); }
        else f.className += ' bv-felt-back';
        if (book.strip) { var st = document.createElement('div'); st.className = 'bv-strip bv-felt-back'; f.appendChild(st); } else art.className += ' bv-full';
        b.style.backgroundColor = (i < n ? (book.backs[i] || '#1a1714') : '#16130f');
        if (book.strip) { var st2 = document.createElement('div'); st2.className = 'bv-strip bv-felt-back bv-r'; b.appendChild(st2); }
      }
      s.style.setProperty('--zu', ((m - i) * .6) + 'px'); s.style.setProperty('--zf', (i * .6) + 'px');
      s.appendChild(f); s.appendChild(b); box.appendChild(s); sheets.push(s);
    }
    layer(); ui();
    /* decode every page now, so no turn ever waits for an image */
    [].forEach.call(box.querySelectorAll('img'), function (im) { im.decoding = 'async'; if (im.decode) im.decode().catch(function () {}); });
  }
  function layer() { var n = sheets.length; sheets.forEach(function (s, i) { s.style.zIndex = i < pos ? i + 1 : n - i + 1; s.classList.toggle('bv-flipped', i < pos); }); }
  function leaves() { return book.duplex ? Math.ceil(book.pages.length / 2) : book.pages.length; }
  /* a blank back cover is only added when the last page is printed on the back of a leaf; with an odd number of pages the book simply ends on its last page */
  function maxPos() { return (book.duplex && book.pages.length % 2 === 1) ? leaves() - 1 : leaves(); }
  function ui() {
    var n = maxPos();
    stage.classList.toggle('bv-closed', pos === 0);
    stage.classList.toggle('bv-ended', pos >= leaves());
    /* the blank back cover isn't shown: the book simply ends on its last page */
    if (sheets[leaves()]) sheets[leaves()].style.visibility = pos >= leaves() ? 'hidden' : '';
    prevB.disabled = pos === 0; nextB.disabled = pos >= n;
    hitL.hidden = pos === 0; hitR.hidden = pos >= n;
    count.textContent = pos === 0 ? 'cover' : (pos >= n && n === leaves()) ? 'the end' : book.duplex ? (2 * pos) + ' – ' + (2 * pos + 1) + ' / ' + book.pages.length : (pos + 1) + ' / ' + n;
  }
  var busy = false;
  function unpeek() { sheets.forEach(function (x) { x.classList.remove('bv-peek'); }); }
  function peek(d) { if (busy) return; var s = sheets[d > 0 ? pos : pos - 1]; if (s) s.classList.add('bv-peek'); }
  hitR.addEventListener('pointerenter', function () { peek(1); }); hitR.addEventListener('pointerleave', unpeek);
  hitL.addEventListener('pointerenter', function () { peek(-1); }); hitL.addEventListener('pointerleave', unpeek);
  function go(d) {
    var n = maxPos(), t = pos + d;
    if (busy || t < 0 || t > n) return; busy = true; unpeek();
    var s = sheets[d > 0 ? pos : t];
    s.style.zIndex = 999;                 /* the turning sheet rides above the rest */
    pos = t; sheets.forEach(function (x, i) { x.classList.toggle('bv-flipped', i < pos); });
    ui();
    setTimeout(function () { layer(); busy = false; }, 850);
  }
  function open(key, el) {
    opener = el; build(key); viewer.classList.add('bv-on');
    requestAnimationFrame(function () { viewer.classList.add('bv-show'); }); q('.bv-close').focus();
  }
  function close() { viewer.classList.remove('bv-show'); setTimeout(function () { viewer.classList.remove('bv-on'); if (opener) opener.focus(); }, 350); }
  [].forEach.call(document.querySelectorAll('[data-book]'), function (el) { el.addEventListener('click', function () { open(el.getAttribute('data-book'), el); }); });
  q('.bv-close').onclick = close;
  viewer.addEventListener('click', function (e) { if (e.target === viewer) close(); });
  nextB.onclick = hitR.onclick = function () { go(1); };
  prevB.onclick = hitL.onclick = function () { go(-1); };
  document.addEventListener('keydown', function (e) {
    if (!viewer.classList.contains('bv-on')) return;
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close();
  });
  var x0 = null;
  viewer.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
})();
