/* MARQUE walkthrough player.
   Builds the whole tour UI from the JSON in #tour-data:
   photo tour with door pins, floor plan, and a 3D cutaway house view (Three.js). */
(function () {
  'use strict';
  var PLAN = window.MarquePlan;
  var dataEl = document.getElementById('tour-data');
  if (!PLAN || !dataEl) return;
  var DATA;
  try { DATA = JSON.parse(dataEl.textContent); } catch (err) { return; }

  var rooms = (DATA.rooms || []).slice();
  var vps = (DATA.viewpoints || []).filter(function (v) { return v && v.photo; });
  if (!vps.length) return;
  var L = DATA.listing || {};
  var planCfg = DATA.plan || {};
  var WALL_H = Math.max(20, Number(planCfg.wallHeight) || 64);
  var esc = PLAN.esc, num = PLAN.num;
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var roomsById = {}, vpsById = {};
  rooms.forEach(function (r) { roomsById[r.id] = r; });
  vps.forEach(function (v, i) { v._i = i; vpsById[v.id] = v; });

  function q(sel) { return document.querySelector(sel); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var ui = {
    stage: q('[data-stage]'), photoWrap: q('[data-photo-wrap]'), viewEl: q('[data-view]'),
    frame: q('[data-frame]'), img: q('[data-img]'), pins: q('[data-pins]'), canvas: q('[data-canvas]'),
    badge: q('[data-badge]'), prev: q('[data-prev]'), next: q('[data-next]'),
    hint: q('[data-hint]'), hint3d: q('[data-hint3d]'), toast: q('[data-toast]'),
    name: q('[data-name]'), count: q('[data-count]'), tools: q('[data-tools]'),
    zoomIn: q('[data-zoom="in"]'), zoomOut: q('[data-zoom="out"]'), reset: q('[data-reset]'),
    vps: q('[data-vps]'), note: q('[data-note]'), rooms: q('[data-rooms]'),
    plan: q('[data-plan]'), planNote: q('[data-plannote]'), info: q('[data-info]'),
    modeBtns: [].slice.call(document.querySelectorAll('[data-mode]')),
    ui3d: q('[data-3dui]'), back3d: q('[data-back3d]'), word3d: q('[data-word3d]'),
    addr3d: q('[data-addr3d]'), roomsel: q('[data-roomsel]'), stepin: q('[data-stepin]'),
    viewBtns: [].slice.call(document.querySelectorAll('[data-view]'))
  };
  if (!ui.stage || !ui.photoWrap || !ui.viewEl || !ui.frame || !ui.img) return;

  /* ---------- static text from the listing ---------- */
  var title = L.title || 'Walkthrough';
  document.title = title + (L.badge ? ' — ' + L.badge : '');
  var titleEl = q('[data-title]'), subEl = q('[data-sub]');
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = [L.address, L.price].filter(Boolean).join(' · ');
  if (L.badge) { ui.badge.textContent = L.badge; ui.badge.hidden = false; }
  var fb = q('[data-foot-badge]'), fn = q('[data-foot-note]');
  if (fb) fb.textContent = L.badge || '';
  if (fn) fn.textContent = L.footnote || '';
  if (ui.addr3d) ui.addr3d.textContent = L.address || '';
  var bigWord = String(L.word || '').toUpperCase();
  if (ui.word3d) { if (bigWord) ui.word3d.textContent = bigWord; else ui.word3d.hidden = true; }
  if (ui.planNote) ui.planNote.textContent = L.planNote || 'Simple plan, not to scale.';
  if (ui.info) {
    var ih = '';
    if (L.price) ih += '<p class="t-price">' + esc(L.price) + '</p>';
    if (L.facts) ih += '<p class="t-facts">' + esc(L.facts) + '</p>';
    if (L.address) ih += '<p class="t-addr">' + esc(L.address) + '</p>';
    if (L.badge || L.footnote) ih += '<p class="t-disc">' + (L.badge ? '<b>' + esc(L.badge) + '.</b> ' : '') + esc(L.footnote || '') + '</p>';
    ui.info.innerHTML = ih || '<p class="t-facts">' + esc(title) + '</p>';
  }

  /* rooms that have at least one photo stop, in plan order */
  var roomsWithVps = [];
  rooms.forEach(function (r) {
    if (vps.some(function (v) { return v.room === r.id; })) roomsWithVps.push(r.id);
  });
  vps.forEach(function (v) { if (roomsWithVps.indexOf(v.room) < 0 && roomsById[v.room]) roomsWithVps.push(v.room); });
  roomsWithVps.forEach(function (rid) {
    var r = roomsById[rid];
    var b = el('button', 't-roomchip', esc(r.name || 'Room'));
    b.type = 'button';
    b.setAttribute('data-room', rid);
    b.setAttribute('aria-pressed', 'false');
    ui.rooms.appendChild(b);
  });
  roomsWithVps.forEach(function (rid) {
    if (!ui.roomsel) return;
    var o = document.createElement('option');
    o.value = rid;
    o.textContent = (roomsById[rid] && roomsById[rid].name) || rid;
    ui.roomsel.appendChild(o);
  });

  /* ---------- state ---------- */
  var BASE = 1.06, MAXZ = 3;
  var cur = 0;
  var view = { z: 1, x: 0, y: 0 };
  var fit = { w: 1, h: 1 };
  var mode = 'photos';
  var roomLast = {};
  var introOff = false;
  var travelling = false;

  var toastTimer = 0;
  function toast(html, ms) {
    if (!ui.toast) return;
    ui.toast.innerHTML = html;
    ui.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { ui.toast.hidden = true; }, ms || 4200);
  }
  function hideHint() {
    if (!introOff) { introOff = true; if (ui.hint) ui.hint.classList.add('is-off'); }
  }

  /* ---------- photo frame, pan and zoom ---------- */
  function aspectOf(vp) {
    if (vp && vp.w && vp.h) return vp.w / vp.h;
    if (ui.img.naturalWidth && ui.img.naturalHeight) return ui.img.naturalWidth / ui.img.naturalHeight;
    return 4 / 3;
  }
  function scale() { return BASE * view.z; }
  function baseT(x, y, S) {
    return 'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + S.toFixed(3) + ')';
  }
  function apply(animate) {
    var S = scale();
    var lx = Math.max(0, (S - 1) * fit.w / 2), ly = Math.max(0, (S - 1) * fit.h / 2);
    view.x = clamp(view.x, -lx, lx);
    view.y = clamp(view.y, -ly, ly);
    ui.viewEl.style.transition = (animate && !reduceMotion) ? 'transform .22s cubic-bezier(.2,.7,.2,1)' : 'none';
    ui.viewEl.style.transform = baseT(view.x, view.y, S);
    ui.pins.style.setProperty('--is', (1 / S).toFixed(3));
    if (ui.zoomIn) ui.zoomIn.disabled = view.z >= MAXZ - 0.01;
    if (ui.zoomOut) ui.zoomOut.disabled = view.z <= 1.01;
  }
  function resetView(animate) {
    view.z = 1; view.x = 0; view.y = 0;
    apply(!!animate);
  }
  function setZoom(z, animate) {
    view.z = clamp(z, 1, MAXZ);
    if (view.z <= 1.001) { view.z = 1; view.x = 0; view.y = 0; }
    apply(animate !== false);
  }
  function layoutFrame() {
    if (mode !== 'photos') return;
    var a = aspectOf(vps[cur]);
    var W = ui.stage.clientWidth, H = ui.stage.clientHeight;
    if (!W || !H) return;
    var fw = Math.min(W, H * a), fh = fw / a;
    fit.w = Math.max(1, fw); fit.h = Math.max(1, fh);
    ui.frame.style.width = fit.w.toFixed(1) + 'px';
    ui.frame.style.height = fit.h.toFixed(1) + 'px';
    apply(false);
  }

  /* ---------- stops, pins, plan ---------- */
  function pinHtml(hs) {
    var isNote = hs.kind === 'note';
    return '<span class="t-pin-dot" aria-hidden="true">' + (isNote ? 'i' : '&#8594;') + '</span>' +
      '<span class="t-pin-label">' + esc(hs.label || (isNote ? 'Note' : 'Next room')) + '</span>';
  }

  function renderPlan(vp) {
    PLAN.renderPlan(ui.plan, DATA, {
      currentRoomId: vp.room,
      marker: { x: num(vp.x, 0), y: num(vp.y, 0), facing: num(vp.facing, 0) }
    });
  }

  function show(i) {
    i = clamp(Number(i) || 0, 0, vps.length - 1);
    if (mode === '3d') setMode('photos');
    cur = i;
    var vp = vps[i];
    var room = roomsById[vp.room] || { name: vp.name || 'Room' };
    roomLast[vp.room] = i;

    if (ui.img.getAttribute('src') !== vp.photo) ui.img.src = vp.photo;
    ui.img.alt = vp.alt || (vp.name ? vp.name + ' — listing photo' : 'Listing photo');

    ui.pins.innerHTML = '';
    (vp.hotspots || []).forEach(function (hs, hi) {
      if (!hs) return;
      if (hs.kind !== 'note' && !vpsById[hs.to]) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 't-pin ' + (hs.kind === 'note' ? 'is-note' : 'is-door');
      b.style.left = clamp(num(hs.x, 50), 0, 100) + '%';
      b.style.top = clamp(num(hs.y, 50), 0, 100) + '%';
      if (num(hs.x, 50) > 62) b.classList.add('is-left');
      b.setAttribute('data-hs', String(hi));
      b.setAttribute('aria-label', hs.label || (hs.kind === 'note' ? 'Note' : 'Go to another room'));
      b.innerHTML = pinHtml(hs);
      ui.pins.appendChild(b);
    });

    ui.name.textContent = vp.name || room.name || ('Stop ' + (i + 1));
    ui.count.textContent = 'Stop ' + (i + 1) + ' of ' + vps.length +
      (roomsWithVps.length > 1 ? ' · Room ' + (roomsWithVps.indexOf(vp.room) + 1) + ' of ' + roomsWithVps.length : '');
    ui.note.textContent = vp.note || '';

    var sibs = vps.filter(function (v) { return v.room === vp.room; });
    if (sibs.length > 1) {
      ui.vps.hidden = false;
      ui.vps.innerHTML = '';
      sibs.forEach(function (v) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 't-vp';
        b.textContent = v.name || ('View ' + (v._i + 1));
        b.setAttribute('data-vp', String(v._i));
        b.setAttribute('aria-pressed', v._i === i ? 'true' : 'false');
        ui.vps.appendChild(b);
      });
    } else {
      ui.vps.hidden = true;
      ui.vps.innerHTML = '';
    }

    if (ui.prev) {
      ui.prev.disabled = i === 0;
      ui.prev.setAttribute('aria-label', i > 0 ? 'Previous stop: ' + (vps[i - 1].name || '') : 'Previous stop (none)');
    }
    if (ui.next) {
      ui.next.disabled = i === vps.length - 1;
      ui.next.setAttribute('aria-label', i < vps.length - 1 ? 'Next stop: ' + (vps[i + 1].name || '') : 'Next stop (none)');
    }
    [].forEach.call(ui.rooms.children, function (c) {
      c.setAttribute('aria-pressed', c.getAttribute('data-room') === vp.room ? 'true' : 'false');
    });

    renderPlan(vp);
    resetView(false);
    layoutFrame();
  }

  function goRoom(roomId) {
    var last = roomLast[roomId];
    var vp = (last != null && vps[last] && vps[last].room === roomId)
      ? vps[last]
      : vps.filter(function (v) { return v.room === roomId; })[0];
    if (!vp) {
      toast('No photo stop for <b>' + esc((roomsById[roomId] || {}).name || 'this room') + '</b> yet.');
      return;
    }
    show(vp._i);
  }

  /* step through a door: zoom toward the pin, then open the next photo */
  function travel(hs) {
    var target = vpsById[hs.to];
    if (!target) return;
    if (reduceMotion || travelling) { if (!travelling) show(target._i); return; }
    travelling = true;
    var S = scale();
    ui.viewEl.style.transformOrigin = clamp(num(hs.x, 50), 0, 100) + '% ' + clamp(num(hs.y, 50), 0, 100) + '%';
    ui.viewEl.style.transition = 'transform .36s cubic-bezier(.45,0,.2,1), opacity .26s ease-in';
    ui.viewEl.style.transform = 'translate(-50%,-50%) scale(' + (S * 1.7).toFixed(3) + ')';
    ui.viewEl.style.opacity = '0';
    window.setTimeout(function () {
      ui.viewEl.style.transition = 'none';
      ui.viewEl.style.transformOrigin = '50% 50%';
      ui.viewEl.style.opacity = '1';
      show(target._i);
      ui.viewEl.style.transition = 'none';
      ui.viewEl.style.opacity = '0';
      ui.viewEl.style.transform = 'translate(-50%,-50%) scale(' + (BASE * 1.12).toFixed(3) + ')';
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          ui.viewEl.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1), opacity .34s ease';
          ui.viewEl.style.opacity = '1';
          ui.viewEl.style.transform = baseT(view.x, view.y, scale());
          window.setTimeout(function () { ui.viewEl.style.transition = ''; travelling = false; }, 520);
        });
      });
    }, 350);
  }

  /* ---------- photo events ---------- */
  ui.pins.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.t-pin') : null;
    if (!b) return;
    e.stopPropagation();
    var hs = (vps[cur].hotspots || [])[Number(b.getAttribute('data-hs'))];
    if (!hs) return;
    hideHint();
    if (hs.kind === 'note') {
      toast('<b>' + esc(hs.label || 'Note') + '</b>' + (hs.text ? ' — ' + esc(hs.text) : ''), 5200);
    } else {
      travel(hs);
    }
  });

  var pointers = new Map();
  var drag = null, pinch = null;

  function pdist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  ui.photoWrap.addEventListener('pointerdown', function (e) {
    if (e.target.closest && (e.target.closest('.t-pin'))) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { ui.photoWrap.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    hideHint();
    if (pointers.size === 1) {
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y };
      ui.photoWrap.classList.add('is-dragging');
      ui.viewEl.style.transition = 'none';
    } else if (pointers.size === 2) {
      drag = null;
      var pts = Array.from(pointers.values());
      pinch = { d0: pdist(pts[0], pts[1]), z0: view.z };
    }
  });
  ui.photoWrap.addEventListener('pointermove', function (e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pointers.size === 2) {
      var pts = Array.from(pointers.values());
      var d = pdist(pts[0], pts[1]);
      if (pinch.d0 > 0) setZoom(pinch.z0 * d / pinch.d0, false);
      return;
    }
    if (drag && e.pointerId === drag.id) {
      view.x = drag.ox + (e.clientX - drag.sx);
      view.y = drag.oy + (e.clientY - drag.sy);
      apply(false);
    }
  });
  function endPhotoPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag && e.pointerId === drag.id) { drag = null; ui.photoWrap.classList.remove('is-dragging'); }
    if (pointers.size === 1) {
      var rest = Array.from(pointers.entries())[0];
      drag = { id: rest[0], sx: rest[1].x, sy: rest[1].y, ox: view.x, oy: view.y };
    }
  }
  ui.photoWrap.addEventListener('pointerup', endPhotoPointer);
  ui.photoWrap.addEventListener('pointercancel', endPhotoPointer);
  ui.photoWrap.addEventListener('dblclick', function (e) {
    if (e.target.closest && e.target.closest('.t-pin')) return;
    if (view.z > 1.01) resetView(true); else { view.z = 2; apply(true); }
  });
  ui.img.addEventListener('load', function () {
    if (mode === 'photos' && vps[cur] && (!vps[cur].w || !vps[cur].h)) layoutFrame();
  });

  if (ui.prev) ui.prev.addEventListener('click', function () { hideHint(); if (cur > 0) show(cur - 1); });
  if (ui.next) ui.next.addEventListener('click', function () { hideHint(); if (cur < vps.length - 1) show(cur + 1); });
  if (ui.zoomIn) ui.zoomIn.addEventListener('click', function () { hideHint(); setZoom(view.z * 1.45); });
  if (ui.zoomOut) ui.zoomOut.addEventListener('click', function () { hideHint(); setZoom(view.z > 1.01 ? view.z / 1.45 : 1); });
  if (ui.reset) ui.reset.addEventListener('click', function () { resetView(true); });

  ui.rooms.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-room]') : null;
    if (b) { hideHint(); goRoom(b.getAttribute('data-room')); }
  });
  ui.vps.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-vp]') : null;
    if (b) { hideHint(); show(Number(b.getAttribute('data-vp'))); }
  });
  if (ui.plan) {
    ui.plan.addEventListener('click', function (e) {
      var g = e.target.closest ? e.target.closest('[data-room]') : null;
      if (g) { hideHint(); goRoom(g.getAttribute('data-room')); }
    });
  }

  /* ---------- 3D dollhouse view (rendered by MarqueDollhouse) ---------- */
  var dh = null;
  var selRoom = '';
  var viewName = 'corner';

  function markView(name) {
    ui.viewBtns.forEach(function (b) {
      var on = !!name && b.getAttribute('data-view') === name;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function disable3DBtn() {
    ui.modeBtns.forEach(function (b) { if (b.getAttribute('data-mode') === '3d') b.disabled = true; });
  }
  function threeFail() {
    toast('The 3D house view needs WebGL, which this browser did not provide. Use the photo tour.');
    disable3DBtn();
  }
  function ensureDollhouse() {
    if (dh) return true;
    if (!window.MarqueDollhouse || !window.THREE) { threeFail(); return false; }
    try {
      dh = window.MarqueDollhouse({
        THREE: window.THREE, plan: PLAN, data: DATA, canvas: ui.canvas, stage: ui.stage,
        reducedMotion: reduceMotion,
        mobile: Math.min(window.innerWidth || 1200, window.innerHeight || 800) < 760,
        onOrbit: function () { markView(''); },
        onPickRoom: function (rid) { goRoom(rid); },
        onPickVp: function (id) { var vp = vpsById[id]; if (vp) show(vp._i); }
      });
    } catch (err) { dh = null; threeFail(); return false; }
    if (!dh.init()) { dh = null; threeFail(); return false; }
    markView('corner');
    return true;
  }

  if (ui.roomsel) {
    ui.roomsel.addEventListener('change', function () {
      var rid = ui.roomsel.value;
      selRoom = rid;
      if (!rid || !dh) return;
      markView('');
      dh.focusRoom(rid);
    });
  }
  if (ui.stepin) {
    ui.stepin.addEventListener('click', function () {
      var rid = selRoom || roomsWithVps[0];
      if (rid) goRoom(rid);
    });
  }
  ui.viewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!dh) return;
      viewName = b.getAttribute('data-view');
      dh.setView(viewName);
      markView(viewName);
      selRoom = '';
      if (ui.roomsel) ui.roomsel.value = '';
    });
  });

  function updateModeBtns() {
    ui.modeBtns.forEach(function (b) {
      var on = b.getAttribute('data-mode') === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setMode(next) {
    if (next === '3d') {
      ui.stage.classList.add('is-3d');
      ui.photoWrap.hidden = true;
      ui.canvas.hidden = false;
      if (!ensureDollhouse()) {
        ui.stage.classList.remove('is-3d');
        ui.photoWrap.hidden = false;
        ui.canvas.hidden = true;
        return;
      }
      mode = '3d';
      ui.tools.hidden = true;
      if (ui.hint) ui.hint.hidden = true;
      if (ui.ui3d) ui.ui3d.hidden = false;
      if (ui.back3d) ui.back3d.hidden = false;
      updateModeBtns();
      dh.setActive(true);
      dh.resize();
      if (!dh.isReady || !dh.isReady()) { /* keep the photo tour usable */ }
    } else {
      mode = 'photos';
      if (dh) dh.setActive(false);
      ui.stage.classList.remove('is-3d');
      ui.canvas.hidden = true;
      ui.photoWrap.hidden = false;
      ui.tools.hidden = false;
      if (ui.ui3d) ui.ui3d.hidden = true;
      if (ui.back3d) ui.back3d.hidden = true;
      if (ui.hint) { ui.hint.hidden = false; ui.hint.classList.toggle('is-off', introOff); }
      updateModeBtns();
      layoutFrame();
    }
  }
  ui.modeBtns.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var t = e.target || {};
    var tag = (t.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) return;
    var k = e.key;
    if (mode === '3d') {
      if (!dh) return;
      if (k === 'ArrowLeft') { dh.orbitKey(-0.12, 0); markView(''); e.preventDefault(); }
      else if (k === 'ArrowRight') { dh.orbitKey(0.12, 0); markView(''); e.preventDefault(); }
      else if (k === 'ArrowUp') { dh.orbitKey(0, -0.06); markView(''); e.preventDefault(); }
      else if (k === 'ArrowDown') { dh.orbitKey(0, 0.06); markView(''); e.preventDefault(); }
      else if (k === '+' || k === '=') { dh.zoomKey(0.9); e.preventDefault(); }
      else if (k === '-' || k === '_') { dh.zoomKey(1.1); e.preventDefault(); }
      else if (k === '0' || k === 'Home') { dh.setView('corner'); markView('corner'); e.preventDefault(); }
      else if (k === 'Escape') { setMode('photos'); e.preventDefault(); }
      return;
    }
    if (k === 'ArrowLeft') { if (cur > 0) { hideHint(); show(cur - 1); } e.preventDefault(); }
    else if (k === 'ArrowRight') { if (cur < vps.length - 1) { hideHint(); show(cur + 1); } e.preventDefault(); }
    else if (k === 'ArrowUp') { view.y += 56; apply(false); hideHint(); e.preventDefault(); }
    else if (k === 'ArrowDown') { view.y -= 56; apply(false); hideHint(); e.preventDefault(); }
    else if (k === '+' || k === '=') { setZoom(view.z * 1.45); hideHint(); e.preventDefault(); }
    else if (k === '-' || k === '_') { setZoom(view.z > 1.01 ? view.z / 1.45 : 1); hideHint(); e.preventDefault(); }
    else if (k === '0' || k === 'Home') { resetView(true); e.preventDefault(); }
  });

  /* ---------- resize ---------- */
  function onResize() {
    if (mode === '3d') { if (dh) dh.resize(); } else layoutFrame();
  }
  window.addEventListener('resize', onResize);
  if (window.ResizeObserver) {
    try { new window.ResizeObserver(onResize).observe(ui.stage); } catch (err) { /* ignore */ }
  }

  /* ---------- start ---------- */
  vps.forEach(function (v) { var im = new Image(); im.src = v.photo; });
  show(0);
  if (L.dollhouse) {
    /* the staged demo opens on the dollhouse; if WebGL is missing the photo tour stays */
    try { setMode('3d'); } catch (err) { /* ignore */ }
  }
})();
