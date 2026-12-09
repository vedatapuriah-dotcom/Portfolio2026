// Crave Busters page: letter-by-letter headline, scroll reveals, count-up numbers
(function () {
  // headline: split into letters
  document.querySelectorAll('[data-split]').forEach(function (el) {
    var words = el.textContent.trim().split(' '), n = 0;
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w) {
      return '<span style="display:inline-block;white-space:nowrap">' + w.split('').map(function (c) {
        return '<span class="ch" aria-hidden="true" style="animation-delay:' + (n++ * 45) + 'ms">' + c + '</span>';
      }).join('') + '</span>';
    }).join(' ');
  });

  function count(el) {
    var target = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    var pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', t0 = performance.now();
    (function tick(t) {
      var p = Math.min((t - t0) / 1400, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (target * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  var items = document.querySelectorAll('.reveal, .panel');
  if (!('IntersectionObserver' in window)) { items.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      en.target.querySelectorAll('[data-count]').forEach(count);
      if (en.target.matches('[data-count]')) count(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: .15 });
  items.forEach(function (e) { io.observe(e); });
  document.querySelectorAll('.stat b[data-count]').forEach(function (b) { io.observe(b); });
})();
