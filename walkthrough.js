/* MARQUE sample walkthrough (demo). Plain JS only: the page is a plain photo gallery when this file does not run. */
(function () {
  var root = document.querySelector('[data-wt]');
  if (!root) return;

  var ROOMS = [
    { name: 'Front garden & entry', src: 'samples/walk/garden.jpg', alt: 'Sample front garden and entry of the fictional demo listing. Stock sample photo.', note: 'Daylight view of the front lawn and the gated entry. Stock sample photo, fictional demo listing.' },
    { name: 'Living room', src: 'samples/walk/living.jpg', alt: 'Sample living room of the fictional demo listing. Stock sample photo.', note: 'Bright sitting room with a gallery wall and tall windows. Stock sample photo, fictional demo listing.' },
    { name: 'Kitchen', src: 'samples/walk/kitchen.jpg', alt: 'Sample kitchen of the fictional demo listing. Stock sample photo.', note: 'Kitchen with a long island and glass doors to the patio. Stock sample photo, fictional demo listing.' },
    { name: 'Dining room & stairs', src: 'samples/walk/dining.jpg', alt: 'Sample dining room and staircase of the fictional demo listing. Stock sample photo.', note: 'Dining table beside the open staircase. Stock sample photo, fictional demo listing.' },
    { name: 'Primary bath', src: 'samples/walk/bath.jpg', alt: 'Sample primary bath of the fictional demo listing. Stock sample photo.', note: 'Bath with a freestanding tub and a glass shower. Stock sample photo, fictional demo listing.' }
  ];

  var viewer = root.querySelector('.wt-viewer');
  var photo = root.querySelector('.wt-photo');
  var pan = root.querySelector('.wt-pan');
  var layers = [].slice.call(root.querySelectorAll('.wt-img'));
  var badge = root.querySelector('.wt-badge');
  var prev = root.querySelector('.wt-prev');
  var next = root.querySelector('.wt-next');
  var nameEl = root.querySelector('[data-wt-name]');
  var countEl = root.querySelector('[data-wt-count]');
  var noteEl = root.querySelector('[data-wt-note]');
  var liveEl = root.querySelector('[data-wt-live]');
  var endEl = root.querySelector('[data-wt-end]');
  var zoomIn = root.querySelector('[data-wt-zoom="in"]');
  var zoomOut = root.querySelector('[data-wt-zoom="out"]');
  var resetBtn = root.querySelector('[data-wt-reset]');
  var chips = [].slice.call(root.querySelectorAll('[data-wt-go]'));
  var planRooms = [].slice.call(root.querySelectorAll('.wt-room'));
  if (!viewer || !photo || !pan || layers.length === 0) return;
  var front = 0;

  var MAX_Z = 3.2;
  var STEP_Z = 1.45;
  var state = { i: 0, z: 1, x: 0, y: 0 };

  function limits() {
    var W = photo.clientWidth || 1;
    var H = photo.clientHeight || 1;
    return { x: Math.max(0, (state.z - 1) * W / 2), y: Math.max(0, (state.z - 1) * H / 2) };
  }
  function clampPan() {
    var l = limits();
    state.x = Math.max(-l.x, Math.min(l.x, state.x));
    state.y = Math.max(-l.y, Math.min(l.y, state.y));
  }
  function apply() {
    clampPan();
    pan.style.transform = 'translate3d(' + state.x.toFixed(1) + 'px,' + state.y.toFixed(1) + 'px,0) scale(' + state.z.toFixed(3) + ')';
    if (zoomIn) zoomIn.disabled = state.z >= MAX_Z - 0.01;
    if (zoomOut) zoomOut.disabled = state.z <= 1.01;
  }
  function resetView() {
    state.z = 1; state.x = 0; state.y = 0;
    pan.classList.add('is-snap');
    apply();
    window.requestAnimationFrame(function () { pan.classList.remove('is-snap'); });
  }
  function setZoom(z) {
    state.z = Math.max(1, Math.min(MAX_Z, z));
    if (state.z <= 1.001) { state.z = 1; state.x = 0; state.y = 0; }
    apply();
  }
  function announce(room) {
    if (liveEl) liveEl.textContent = room.name + ', room ' + (state.i + 1) + ' of ' + ROOMS.length + '.';
  }

  /* short crossfade between rooms: the next photo loads behind the current one, then the layers swap */
  function swapPhoto(room, instant) {
    var cur = layers[front];
    var nextLayer = layers[front === 0 ? 1 : 0];
    if (!nextLayer) { cur.src = room.src; cur.alt = room.alt; return; }
    var reveal = function () {
      nextLayer.onload = null; nextLayer.onerror = null;
      nextLayer.alt = room.alt;
      nextLayer.removeAttribute('aria-hidden');
      cur.alt = '';
      cur.setAttribute('aria-hidden', 'true');
      if (instant) {
        pan.classList.add('is-snap');
        nextLayer.classList.add('is-current');
        cur.classList.remove('is-current');
        front = front === 0 ? 1 : 0;
        window.requestAnimationFrame(function () { pan.classList.remove('is-snap'); });
      } else {
        nextLayer.classList.add('is-current');
        cur.classList.remove('is-current');
        front = front === 0 ? 1 : 0;
      }
    };
    nextLayer.classList.remove('is-current');
    if (nextLayer.getAttribute('src') === room.src && nextLayer.complete && nextLayer.naturalWidth) { reveal(); return; }
    nextLayer.onload = function () { reveal(); };
    nextLayer.onerror = function () { cur.src = room.src; cur.alt = room.alt; };
    nextLayer.alt = '';
    nextLayer.setAttribute('aria-hidden', 'true');
    nextLayer.src = room.src;
  }

  function show(i, instant) {
    i = Math.max(0, Math.min(ROOMS.length - 1, i));
    var room = ROOMS[i];
    var first = !root.classList.contains('is-live');
    state.i = i;
    swapPhoto(room, instant || first);
    resetView();
    if (nameEl) nameEl.textContent = room.name;
    if (countEl) countEl.textContent = 'Room ' + (i + 1) + ' of ' + ROOMS.length;
    if (noteEl) noteEl.textContent = room.note;
    if (endEl) endEl.hidden = i !== ROOMS.length - 1;
    if (prev) {
      prev.disabled = i === 0;
      prev.setAttribute('aria-label', i > 0 ? 'Previous room: ' + ROOMS[i - 1].name : 'Previous room (none, this is the first room)');
    }
    if (next) {
      next.disabled = i === ROOMS.length - 1;
      next.setAttribute('aria-label', i < ROOMS.length - 1 ? 'Next room: ' + ROOMS[i + 1].name : 'Next room (none, this is the last room)');
    }
    chips.forEach(function (c) { c.setAttribute('aria-pressed', Number(c.getAttribute('data-wt-go')) === i ? 'true' : 'false'); });
    planRooms.forEach(function (g) { g.classList.toggle('is-current', Number(g.getAttribute('data-plan')) === i); });
    if (badge) badge.textContent = 'SAMPLE / DEMO — NOT A REAL LISTING';
    announce(room);
    [ROOMS[i - 1], ROOMS[i + 1]].forEach(function (r) { if (r) { var p = new Image(); p.src = r.src; } });
  }

  /* drag to look around: mouse, pen and touch */
  var drag = null;
  photo.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: state.x, oy: state.y };
    photo.classList.add('is-dragging');
    try { photo.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    try { photo.focus({ preventScroll: true }); } catch (err) { photo.focus(); }
  });
  photo.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    state.x = drag.ox + (e.clientX - drag.sx);
    state.y = drag.oy + (e.clientY - drag.sy);
    apply();
  });
  function endDrag(e) {
    if (!drag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    drag = null;
    photo.classList.remove('is-dragging');
  }
  photo.addEventListener('pointerup', endDrag);
  photo.addEventListener('pointercancel', endDrag);
  photo.addEventListener('lostpointercapture', function () { drag = null; photo.classList.remove('is-dragging'); });
  photo.addEventListener('dblclick', function () { setZoom(state.z > 1.01 ? 1 : 2); });

  if (prev) prev.addEventListener('click', function () { show(state.i - 1); });
  if (next) next.addEventListener('click', function () { show(state.i + 1); });
  if (zoomIn) zoomIn.addEventListener('click', function () { setZoom(state.z * STEP_Z); });
  if (zoomOut) zoomOut.addEventListener('click', function () { setZoom(state.z > 1.01 ? state.z / STEP_Z : 1); });
  if (resetBtn) resetBtn.addEventListener('click', function () { resetView(); });
  chips.forEach(function (c) {
    c.addEventListener('click', function () { show(Number(c.getAttribute('data-wt-go'))); });
  });

  /* keyboard: left/right move rooms, up/down tilt the view, plus, minus and 0 zoom */
  viewer.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft') { if (state.i > 0) show(state.i - 1); e.preventDefault(); }
    else if (k === 'ArrowRight') { if (state.i < ROOMS.length - 1) show(state.i + 1); e.preventDefault(); }
    else if (k === 'ArrowUp') { state.y += 56; apply(); e.preventDefault(); }
    else if (k === 'ArrowDown') { state.y -= 56; apply(); e.preventDefault(); }
    else if (k === '+' || k === '=') { setZoom(state.z * STEP_Z); e.preventDefault(); }
    else if (k === '-' || k === '_') { setZoom(state.z > 1.01 ? state.z / STEP_Z : 1); e.preventDefault(); }
    else if (k === '0' || k === 'Home') { resetView(); e.preventDefault(); }
  });

  /* Start the tour cue: bring the viewer into view and hand it keyboard focus */
  var startLink = document.querySelector('.wt-start');
  if (startLink) {
    startLink.addEventListener('click', function () {
      window.setTimeout(function () {
        try { photo.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }, 420);
    });
  }

  window.addEventListener('resize', function () { apply(); });

  root.classList.add('is-live');
  show(0, true);
})();
