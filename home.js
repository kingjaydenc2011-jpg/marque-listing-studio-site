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

  /* 4. Hero listing film: plays on load, no button ------------------------------
     With reduced motion (or if the browser blocks autoplay), the poster stays and
     a small play button starts the film only when the visitor asks. */
  var hf = doc.querySelector('[data-hero-film]');
  if (hf) {
    var hv = hf.querySelector('.hero-film-video');
    var hp = hf.querySelector('.hero-film-poster');
    var hb = hf.querySelector('[data-hero-play]');
    var ht = hf.querySelector('[data-hero-play-txt]');
    var manual = false;

    var showPoster = function (on) {
      if (hp) hp.hidden = !on;
      if (hv) hv.hidden = on;
      hf.classList.toggle('is-poster', on);
    };
    var syncBtn = function () {
      if (!hb || !hv) return;
      var playing = !hv.paused && !hv.ended;
      if (ht) ht.textContent = playing ? 'Pause film' : 'Play film';
      hb.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' the SAMPLE / DEMO listing film');
      hf.classList.toggle('is-playing', playing);
      hb.hidden = !manual;
    };
    var fallBackToPoster = function () {
      if (!hv) return;
      manual = true;
      hv.removeAttribute('autoplay');
      hv.pause();
      showPoster(true);
      syncBtn();
    };

    if (hv && hb) {
      hb.addEventListener('click', function () {
        if (hv.paused || hv.ended) {
          if (hp) hp.hidden = true;
          hv.hidden = false;
          hv.setAttribute('preload', 'auto');
          var p = hv.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          hv.pause();
        }
      });
      hv.addEventListener('play', syncBtn);
      hv.addEventListener('pause', syncBtn);
      if (reduce) {
        hv.setAttribute('preload', 'none');
        fallBackToPoster();
      } else {
        var hp2 = hv.play();
        if (hp2 && hp2.catch) hp2.catch(function () { fallBackToPoster(); });
      }
    }
  }
})();
