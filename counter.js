(function () {
  try {
    var k = 'marque_hit';
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, '1');
    var u = 'https://abacus.jasoncameron.dev/hit/marque-listing-studio-site/home';
    if (window.fetch) {
      fetch(u, { mode: 'no-cors', cache: 'no-store' }).catch(function () {});
    } else {
      var img = new Image();
      img.src = u;
    }
  } catch (e) {}
})();
