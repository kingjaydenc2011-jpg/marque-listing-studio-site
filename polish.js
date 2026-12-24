/* MARQUE site polish. Plain JS, progressive enhancement only: reveals, active nav state.
   Everything stays visible with JS off, and all motion is skipped for prefers-reduced-motion. */
(function () {
  var html = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var canObserve = 'IntersectionObserver' in window;

  /* 1. subtle scroll reveals ------------------------------------------------ */
  var items = [].slice.call(document.querySelectorAll('[data-reveal]'));
  if (items.length) {
    if (reduce || !canObserve) {
      items.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      html.classList.add('rv-ready');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -7% 0px', threshold: 0.05 });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  /* 2. active nav state for in-page section links (services page) ----------- */
  var links = [].slice.call(document.querySelectorAll('.site-nav-links a[href^="#"]'));
  if (links.length && canObserve) {
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var sec = document.getElementById(id);
      if (sec) map[id] = a;
    });
    var setActive = function (a) {
      links.forEach(function (l) { l.classList.remove('is-active'); l.removeAttribute('aria-current'); });
      if (a) { a.classList.add('is-active'); a.setAttribute('aria-current', 'location'); }
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(map[en.target.id]); });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }
})();
