// MARQUE Monograph 3D prototype — thin presentation layer over the vendored Big Bang Planner engine.
// The engine (vendor/bigbangplanner) does all scene building, navigation and first-person walking.
// This file only adds Monograph finishing: palette, labels, the illustrative banner and a guided tour.
import { start } from './vendor/bigbangplanner/engine/engine.js';
import * as THREE from 'three';
import house from './house.js';

const $ = id => document.getElementById(id);

// Tiny local guard: if WebGL is unavailable the user still sees a clear message instead of a blank page.
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
if (!webglAvailable()) {
  const note = document.createElement('div');
  note.id = 'webglFallback';
  note.innerHTML = '<b>3D preview unavailable in this browser.</b><span>WebGL is switched off or not supported here. Try a current desktop or mobile browser with hardware acceleration enabled.</span>';
  document.body.appendChild(note);
  $('tour').disabled = true;
} else {
  start(house);
  decorate();
}

function decorate() {
  const api = window.__house;

  // ---------- Monograph naming (the engine wrote the house file's name and credits) ----------
  $('title').textContent = 'Alderwood House';
  $('subtitle').textContent = 'Fictional sample house · illustrative 3D model';
  document.title = 'Alderwood House — 3D walkthrough (demo) · MARQUE Listing Studio';
  $('credits').textContent = 'SAMPLE / DEMO — fictional sample house. Layout, dimensions and furniture are invented; not a real property or survey. Engine: Big Bang Planner (MIT) · 3D: three.js (MIT).';

  // ---------- Studio sky, ground and light: warm dusk-neutral backdrop, soft pool of light under the house ----------
  if (api?.scene) {
    const scene = api.scene;
    // Vertical gradient sky drawn on a small canvas (no image file to download)
    const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256;
    const sg = sky.getContext('2d'), grad = sg.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#F5F0E6'); grad.addColorStop(0.5, '#EEE8DC'); grad.addColorStop(1, '#DCD1BE');
    sg.fillStyle = grad; sg.fillRect(0, 0, 4, 256);
    const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = skyTex;
    scene.environmentIntensity = 0.55;
    api.renderer.toneMappingExposure = 1.04;
    scene.traverse(o => {
      if (o.isHemisphereLight) { o.color.set('#FFF8EC'); o.groundColor.set('#A79C89'); o.intensity = 0.82; }
      if (o.isDirectionalLight) {
        o.color.set('#FFE8C8'); o.intensity = 2.5;            // warmer sun
        if (o.shadow) { o.shadow.radius = 3; o.shadow.normalBias = 0.025; }
      }
      if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters?.width === 400 && o.material?.color) {
        // Studio ground: soft radial pool centred under the house instead of one flat colour
        const cv = document.createElement('canvas'); cv.width = cv.height = 512;
        const c2 = cv.getContext('2d'), rg = c2.createRadialGradient(256, 256, 8, 256, 256, 256);
        rg.addColorStop(0, '#E7DFCE'); rg.addColorStop(0.05, '#DFD6C4'); rg.addColorStop(0.16, '#D3C9B5'); rg.addColorStop(0.4, '#C9BDA7'); rg.addColorStop(1, '#C9BDA7');
        c2.fillStyle = rg; c2.fillRect(0, 0, 512, 512);
        const gt = new THREE.CanvasTexture(cv); gt.colorSpace = THREE.SRGBColorSpace;
        o.material.color.set('#FFFFFF'); o.material.map = gt; o.material.needsUpdate = true;
        o.position.x = 8.125; o.position.z = 5.95;            // centre the pool under the house
      }
    });
    // Low warm bounce light from the north so shaded rooms keep a little colour instead of going grey
    const bounce = new THREE.DirectionalLight('#FFE3C0', 0.34);
    bounce.position.set(3, 9, -22); bounce.target.position.set(8.1, 1.0, 6.0);
    scene.add(bounce, bounce.target);
  }

  // ---------- First-person walk is keyboard-only: make that explicit on touch devices ----------
  const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  const walkBtn = $('vWalk');
    walkBtn.title = 'Walk inside: W A S D / arrow keys, mouse to look, Esc to exit';
    if (touchOnly) {
      walkBtn.disabled = true;
      walkBtn.textContent = 'Walk (desktop)';
      walkBtn.title = 'Walking inside needs a keyboard — on touch screens use the dollhouse, room cards and the auto tour.';
    }

  // ---------- Cinematic tour: a wide establishing arc, then slow room flights, then a gentle pull-back ----------
  const TOUR = ['hall', 'living', 'dining', 'kitchen', 'primary', 'ensuite', 'bed2', 'bath', 'terrace'];
  const byId = Object.fromEntries(api.rooms.map(r => [r.id, r]));
  const DWELL_MS = 5000, INTRO_MS = 4800, OUTRO_MS = 3400, SETTLE_MS = 1100;
  const tourBtn = $('tour');
  const tourBar = $('tourBar'), tourStepEl = $('tourStep'), tourNextBtn = $('tourNext');
  let timer = null, running = false, index = -1, camAnim = null;

  // House centre and span, read from the model, so the wide shots frame it exactly like the dollhouse view.
  const pts = api.rooms.flatMap(r => r.polygon);
  const hx = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2;
  const hz = (Math.min(...pts.map(p => p[1])) + Math.max(...pts.map(p => p[1]))) / 2;
  const span = Math.hypot(Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1])));
  const lookV = () => new THREE.Vector3(hx, 0.9, hz);
  const fullDistance = () => {
    const tan = Math.tan(THREE.MathUtils.degToRad(api.camera.fov / 2));
    return Math.max(span * 0.68 / 2 / tan, span / 2 / (tan * api.camera.aspect)) * 1.12;
  };
  const fullPose = () => { const d = fullDistance(); return new THREE.Vector3(hx + d * 0.38, d * 0.72, hz + d * 0.58); };
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // Slow, eased camera move on its own frame loop: no sudden turns, one move at a time.
  function moveCamera(from, to, lookFrom, lookTo, ms, done) {
    if (camAnim) camAnim();
    const t0 = performance.now();
    let raf = 0;
    const step = now => {
      const t = Math.min((now - t0) / ms, 1), k = easeInOut(t);
      api.camera.position.lerpVectors(from, to, k);
      api.controls.target.lerpVectors(lookFrom, lookTo, k);
      if (t < 1) { raf = requestAnimationFrame(step); return; }
      camAnim = null; if (done) done();
    };
    camAnim = () => { cancelAnimationFrame(raf); camAnim = null; };
    raf = requestAnimationFrame(step);
  }
  // Establishing shot: a high arc from the west side across the front of the house, settling on the dollhouse view.
  function playIntro(done) {
    const d = fullDistance(), end = fullPose();
    const from = new THREE.Vector3(hx - d * 0.95, Math.max(7, d * 1.02), hz + d * 1.15);
    moveCamera(from, end, lookV(), lookV(), INTRO_MS, done);
  }
  // Closing shot: a slow lift and pull-back from the dollhouse view.
  function playOutro(done) {
    const d = fullDistance(), from = api.camera.position.clone(), look = api.controls.target.clone();
    const to = new THREE.Vector3(hx + d * 0.33, d * 0.9, hz + d * 0.64);
    moveCamera(from, to, look, lookV(), OUTRO_MS, done);
  }

  const tourIdle = () => '<span class="tour-icon" aria-hidden="true">\u25B6</span> Take the auto tour';
  const tourStop = () => '<span class="tour-icon" aria-hidden="true">\u25A0</span> Stop tour';
  function setTourUI(on) {
    running = on;
    tourBtn.classList.toggle('running', on);
    tourBtn.setAttribute('aria-pressed', String(on));
    tourBtn.innerHTML = on ? tourStop() : tourIdle();
    tourBar.hidden = !on;
  }
  function stopTour(returnToOverview) {
    if (!running) return;
    clearTimeout(timer); timer = null;
    if (camAnim) camAnim();
    setTourUI(false);
    if (returnToOverview) {
      $('info').hidden = true;                             // the room card belongs to the tour stop, not the overview
      api.exitSingle();                                    // smooth flight back to the dollhouse
    }
  }
  function tourStep() {
    if (!running) return;
    if (camAnim) camAnim();                                // skips a running intro or closing move
    index += 1;
    if (index >= TOUR.length) {                            // closing: back to the whole house, then a gentle pull-back
      tourStepEl.textContent = 'Closing view · the whole house';
      tourNextBtn.hidden = true;
      $('info').hidden = true;
      api.exitSingle();                                    // engine flight back to the dollhouse
      timer = setTimeout(() => { if (running) playOutro(() => { if (running) setTourUI(false); }); }, SETTLE_MS);
      return;
    }
    const room = byId[TOUR[index]];
    if (room) {
      api.showSingle(room);                                // engine handles the 900 ms eased flight + wall cutaway
      tourStepEl.textContent = 'Room ' + (index + 1) + ' of ' + TOUR.length + ' · ' + room.name;
      tourNextBtn.hidden = false;
    }
    timer = setTimeout(tourStep, DWELL_MS);
  }
  tourNextBtn.onclick = () => { if (!running) return; clearTimeout(timer); timer = null; tourStep(); };
  tourBtn.onclick = () => {
    if (running) { stopTour(true); return; }
    if (walkingNow()) return;
    $('vFull').click();                                    // start from the dollhouse overview
    index = -1;
    setTourUI(true);
    tourStepEl.textContent = 'Establishing view · Alderwood House';
    tourNextBtn.hidden = false;
    playIntro(() => { if (running) tourStep(); });
  };
  const walkingNow = () => document.body.classList.contains('walking');
  // Any direct interaction with the scene or keyboard cancels the tour so the user stays in control.
  addEventListener('pointerdown', e => { if (running && !e.target.closest('#tour, #tourBar')) stopTour(true); }, true);
  addEventListener('wheel', () => { if (running) stopTour(true); }, { capture: true, passive: true });
  addEventListener('keydown', e => {
    if (!running) return;
    if (['Escape', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) stopTour(true);
  });
  // ---------- Active view state (the engine only toggles Measure by itself) ----------
  const setActive = id => {
    for (const v of ['vFull', 'vTop']) $(v).setAttribute('aria-pressed', String(v === id));
  };
  // Clicking any view button ends the tour cleanly before that view runs.
  for (const id of ['vFull', 'vTop', 'vWalk', 'vPlan', 'vMeasure']) {
    $(id).addEventListener('click', () => {
      if (running) { clearTimeout(timer); timer = null; if (camAnim) camAnim(); setTourUI(false); }
      if (id === 'vFull' || id === 'vTop') setActive(id);
    });
  }
  $('roomChipExit').addEventListener('click', () => setActive('vFull'));
  // Walk mode hides the panel; when it ends, show Dollhouse as the active view again.
  let wasWalking = false;
  new MutationObserver(() => {
    const walking = walkingNow();
    if (walking !== wasWalking) { wasWalking = walking; setActive(walking ? 'vWalk' : 'vFull'); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  setActive('vFull');

  // ---------- Small screens: keep the 3D view clear of the bottom sheet ----------
  // The engine fits the house to the whole window. On phones the bottom sheet covers the lower part of the
  // canvas, so shift the rendered view up by half the covered height (no zoom) while the sheet is open.
  const panelEl = $('panel');
  const narrow = matchMedia('(max-width: 760px)');
  function syncViewOffset() {
    if (!api?.camera) return;
    const w = innerWidth, h = innerHeight;
    const sheet = panelEl.getBoundingClientRect();
    const covered = narrow.matches && !walkingNow() && !panelEl.classList.contains('collapsed')
      ? Math.max(0, Math.round(h - sheet.top)) : 0;
    if (covered > 0) api.camera.setViewOffset(w, h, 0, covered / 2, w, h);
    else api.camera.clearViewOffset();
  }
  addEventListener('resize', syncViewOffset);
  new MutationObserver(syncViewOffset).observe(panelEl, { attributes: true, attributeFilter: ['class'] });
  new ResizeObserver(syncViewOffset).observe(panelEl);
  syncViewOffset();

  // On phones the room labels crowd the small canvas, so start with names off; the Show switch turns them on.
  if (narrow.matches) { $('optNames').checked = false; $('optNames').dispatchEvent(new Event('change')); }

  // The engine computes its first view before it knows the window aspect ratio, so ask for the
  // dollhouse view once here: the house then fits the real window (and the shifted view above).
  $('vFull').click();

  // ---------- Room links: the web address follows the open room (alderwood-3d/#kitchen) ----------
  const byName = Object.fromEntries(api.rooms.map(r => [r.name, r]));
  const roomChip = $('roomChip');
  let linkedRoom = null;
  function syncRoomLink() {
    const room = !roomChip.hidden ? byName[$('roomChipName').textContent] : null;
    const id = room ? room.id : '';
    if (id === linkedRoom) return;
    const hadRoom = !!linkedRoom;
    linkedRoom = id;
    history.replaceState(null, '', location.pathname + location.search + (id ? '#' + id : ''));
    if (!id && hadRoom) $('info').hidden = true;           // the room closed (Esc, Exit, another view): its card goes too
  }
  new MutationObserver(syncRoomLink).observe(roomChip, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true });
  function openRoomFromHash() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = ''; }
    const room = byId[id];
    if (!room) return false;
    api.showSingle(room);
    return true;
  }
  addEventListener('hashchange', () => {
    if (running) stopTour(false);
    if (!openRoomFromHash() && !location.hash) { $('info').hidden = true; api.exitSingle(); }
  });
  // Deep link: open the room named in the address straight away.
  openRoomFromHash();
}
