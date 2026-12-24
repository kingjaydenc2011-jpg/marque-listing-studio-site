/* MARQUE before/after reveal. Progressive enhancement: without JS the markup stays two plain images. */
(function () {
  var roots = document.querySelectorAll('[data-ba]');
  Array.prototype.forEach.call(roots, function (root) {
    var stage = root.querySelector('.ba-stage');
    var range = root.querySelector('.ba-range');
    var btns = root.querySelectorAll('[data-ba-set]');
    if (!stage || !range) return;

    function paint(v) {
      v = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      stage.style.setProperty('--pos', v + '%');
      if (String(range.value) !== String(v)) range.value = v;
      Array.prototype.forEach.call(btns, function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-ba-set')) === v ? 'true' : 'false');
      });
    }

    root.classList.add('is-live');
    paint(range.value || 55);
    range.addEventListener('input', function () { paint(range.value); });
    range.addEventListener('change', function () { paint(range.value); });
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        paint(b.getAttribute('data-ba-set'));
        try { range.focus({ preventScroll: true }); } catch (e) { range.focus(); }
      });
    });
    range.addEventListener('focus', function () { root.classList.add('is-focus'); });
    range.addEventListener('blur', function () { root.classList.remove('is-focus'); });
  });
})();
