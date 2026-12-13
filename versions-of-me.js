// Versions of Me: single-fold flip + slideshow
(function () {
  var N = 10, i = 0;
  var book = document.getElementById('book'), stage = document.getElementById('stage');
  var layers = [].slice.call(document.querySelectorAll('.layer'));
  var count = document.getElementById('count');

  function show() {
    layers.forEach(function (l) {
      var ids = l.dataset.slides.split(' ').map(Number);
      var on = ids.indexOf(i) > -1;
      l.classList.toggle('on', on);
      l.classList.toggle('past', !on && ids[0] < i);
    });
    book.dataset.s = i <= 1 ? 0 : (i <= 3 ? i - 1 : 2); // the fold keeps its last pose when leaving
    count.textContent = (i + 1) + ' / ' + N;
  }
  function go(d) { i = (i + d + N) % N; show(); }

  ['prev'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { go(-1); }); });
  ['next'].forEach(function (id) { document.getElementById(id).addEventListener('click', function () { go(1); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'Escape') stage.classList.remove('full');
  });

  // swipe
  var x0 = null;
  stage.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  stage.addEventListener('pointerup', function (e) {
    if (x0 !== null && Math.abs(e.clientX - x0) > 50 && !e.target.closest('.circle')) go(e.clientX < x0 ? 1 : -1);
    x0 = null;
  });

  // expand
  document.getElementById('expand').addEventListener('click', function () {
    if (stage.requestFullscreen && !stage.classList.contains('full')) {
      stage.requestFullscreen().catch(function () { stage.classList.add('full'); });
    } else if (document.fullscreenElement) { document.exitFullscreen(); }
    else { stage.classList.toggle('full'); }
  });

  show();
})();
