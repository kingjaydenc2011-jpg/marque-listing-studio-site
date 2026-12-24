/* MARQUE before/after reveal. Progressive enhancement: without JS the markup stays two plain images. */
(function () {
  var roots = document.querySelectorAll('[data-ba]');
  Array.prototype.forEach.call(roots, function (root) {
    var stage = root.querySelector('.ba-stage');
    var range = root.querySelector('.ba-range');
    var btns = root.querySelectorAll('[data-ba-set]');
    if (!stage || !range) return;
    var glideTimer = null;

    function paint(v, glide) {
      v = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      stage.style.setProperty('--pos', v + '%');
      /* near either edge, keep the round handle fully inside the photo instead of half cut off */
      stage.style.setProperty('--knob-x', v < 9 ? '29px' : v > 91 ? '-29px' : '0px');
      if (String(range.value) !== String(v)) range.value = v;
      Array.prototype.forEach.call(btns, function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-ba-set')) === v ? 'true' : 'false');
      });
      if (glide) {
        root.classList.add('is-gliding');
        window.clearTimeout(glideTimer);
        glideTimer = window.setTimeout(function () { root.classList.remove('is-gliding'); }, 300);
      }
    }

    root.classList.add('is-live');
    paint(range.value || 55, false);
    /* dragging the handle or using the arrow keys should track the finger at once, so no glide there */
    range.addEventListener('input', function () { root.classList.remove('is-gliding'); paint(range.value, false); });
    range.addEventListener('change', function () { paint(range.value, false); });
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        paint(b.getAttribute('data-ba-set'), true);
        try { range.focus({ preventScroll: true }); } catch (e) { range.focus(); }
      });
    });
    range.addEventListener('focus', function () { root.classList.add('is-focus'); });
    range.addEventListener('blur', function () { root.classList.remove('is-focus'); });
  });
})();
