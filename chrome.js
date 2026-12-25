/* MARQUE content-page header menu. Same drawer behaviour as the home page header.
   Progressive: with JS off the page is still complete and readable. */
(function () {
  var doc = document;
  var hd = doc.getElementById('hd');
  var toggle = doc.getElementById('hdToggle');
  var drawer = doc.getElementById('hdDrawer');
  if (!hd || !toggle || !drawer) return;

  function setMenu(open) {
    hd.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    drawer.hidden = !open;
  }
  toggle.addEventListener('click', function () {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  drawer.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a')) setMenu(false);
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
})();
