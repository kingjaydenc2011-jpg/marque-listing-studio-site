/* MARQUE home page — small, dependency-free enhancements.
   Everything is progressive: with JS off, the page is still complete and readable. */
(function () {
  var doc = document;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 1. Header: solid background after the hero starts to leave, mobile menu ------- */
  var hd = doc.getElementById('hd');
  var toggle = doc.getElementById('hdToggle');
  var drawer = doc.getElementById('hdDrawer');

  function onScroll() {
    if (!hd) return;
    hd.classList.toggle('is-stuck', window.scrollY > 28);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function setMenu(open) {
    if (!hd || !toggle || !drawer) return;
    hd.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    drawer.hidden = !open;
  }
  if (toggle && drawer) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    drawer.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* 2. Hero mockups: gentle pointer tilt on the three floating samples (desktop only) */
  var hero = doc.querySelector('.hero');
  var stage = doc.querySelector('.hero-stage');
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  if (hero && stage && fine && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      stage.style.setProperty('--mx', x.toFixed(3));
      stage.style.setProperty('--my', y.toFixed(3));
    });
    hero.addEventListener('pointerleave', function () {
      stage.style.setProperty('--mx', '0');
      stage.style.setProperty('--my', '0');
    });
  }

  /* 3. Sample films: load and play only when the visitor asks -------------------- */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-film]'), function (film) {
    var btn = film.querySelector('[data-play]');
    var video = film.querySelector('.film-video');
    if (!btn || !video) return;
    btn.addEventListener('click', function () {
      var src = video.getAttribute('data-src');
      if (src && !video.getAttribute('src')) video.setAttribute('src', src);
      film.classList.add('is-playing');
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      try { video.focus({ preventScroll: true }); } catch (e) { video.focus(); }
    });
    video.addEventListener('ended', function () {
      film.classList.remove('is-playing');
      btn.focus();
    });
  });
})();
