// MARQUE Monograph 3D prototype — thin presentation layer over the vendored Big Bang Planner engine.
// The engine (vendor/bigbangplanner) does all scene building, navigation and first-person walking.
// This file only adds Monograph finishing: palette, labels, the illustrative banner and a guided tour.
import { start } from './vendor/bigbangplanner/engine/engine.js';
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

  // ---------- Palette: bone studio backdrop instead of the engine's grey-green default ----------
  if (api?.scene) {
    api.scene.background.set('#EDE7DB');
    api.scene.environmentIntensity = 0.5;
    api.scene.traverse(o => {
      if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters?.width === 400 && o.material?.color) {
        o.material.color.set('#DED5C3');                      // studio ground
      }
    });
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

  // ---------- Cinematic tour: a slow, hands-free sequence of the engine's smooth room flights ----------
  const TOUR = ['hall', 'living', 'dining', 'kitchen', 'primary', 'ensuite', 'bed2', 'bath', 'terrace'];
  const byId = Object.fromEntries(api.rooms.map(r => [r.id, r]));
  const DWELL_MS = 5000, INTRO_MS = 1700;
  const tourBtn = $('tour');
  const tourBar = $('tourBar'), tourStepEl = $('tourStep'), tourNextBtn = $('tourNext');
  let timer = null, running = false, index = -1;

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
    setTourUI(false);
    if (returnToOverview) {
      $('info').hidden = true;                             // the room card belongs to the tour stop, not the overview
      api.exitSingle();                                    // smooth flight back to the dollhouse
    }
  }
  function tourStep() {
    if (!running) return;
    index += 1;
    if (index >= TOUR.length) {                            // finale: back to the full house
      tourStepEl.textContent = 'Finale · the whole house';
      tourNextBtn.hidden = true;
      timer = setTimeout(() => { if (running) { setTourUI(false); $('info').hidden = true; api.exitSingle(); } }, DWELL_MS);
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
    tourStepEl.textContent = 'Starting the tour…';
    tourNextBtn.hidden = false;
    timer = setTimeout(tourStep, INTRO_MS);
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
      if (running) { clearTimeout(timer); timer = null; setTourUI(false); }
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
