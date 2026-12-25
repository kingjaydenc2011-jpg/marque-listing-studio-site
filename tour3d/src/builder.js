/* MARQUE tour builder — offline single page.
   Steps: listing details, rooms and doors, viewpoints and door links, check and export.
   Saves a draft in this browser; exports a project .json and a single-file tour .html. */
(function () {
  'use strict';
  var PLAN = window.MarquePlan;
  var EXP = window.MARQUE_EXPORT || {};
  if (!PLAN) return;
  var esc = PLAN.esc, num = PLAN.num;
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var STORE = 'marque-tour-builder-v1';

  var state = blank();
  var step = 1;
  var selRoom = null, selVp = null, selHs = null;
  var photoFor = null;
  var saveTimer = 0;
  var dragRoom = null, dragPin = null, dragMarker = null;

  function q(sel) { return document.querySelector(sel); }
  function qa(sel) { return [].slice.call(document.querySelectorAll(sel)); }

  function blank() {
    return {
      version: 1,
      listing: { title: '', address: '', price: '', facts: '', badge: '', footnote: '', planNote: '' },
      plan: { width: 640, height: 480, wallHeight: 64 },
      rooms: [], doors: [], viewpoints: []
    };
  }

  function uid(prefix, list) {
    var max = 0;
    (list || []).forEach(function (o) {
      var m = /(\d+)$/.exec(o.id || '');
      if (m) max = Math.max(max, Number(m[1]));
    });
    return prefix + (max + 1);
  }

  function norm(data) {
    var d = blank();
    if (!data || typeof data !== 'object') return d;
    if (data.listing && typeof data.listing === 'object') {
      Object.keys(d.listing).forEach(function (k) {
        if (typeof data.listing[k] === 'string') d.listing[k] = data.listing[k];
      });
    }
    if (data.plan && typeof data.plan === 'object') {
      d.plan.wallHeight = clamp(num(data.plan.wallHeight, 64), 20, 240) || 64;
    }
    d.rooms = (Array.isArray(data.rooms) ? data.rooms : []).map(function (r, i) {
      r = r || {};
      return {
        id: String(r.id || ('r' + (i + 1))),
        name: String(r.name || 'Room ' + (i + 1)),
        x: num(r.x, 40), y: num(r.y, 40),
        w: Math.max(10, num(r.w, 160)), d: Math.max(10, num(r.d, 120)),
        outdoor: !!r.outdoor
      };
    });
    d.doors = (Array.isArray(data.doors) ? data.doors : []).map(function (x, i) {
      x = x || {};
      return {
        id: String(x.id || ('d' + (i + 1))),
        a: String(x.a || ''), b: String(x.b || ''),
        at: clamp(num(x.at, 0.5), 0, 1),
        width: Math.max(8, num(x.width, 34)),
        label: String(x.label || '')
      };
    }).filter(function (door) {
      return d.rooms.some(function (r) { return r.id === door.a; }) &&
        d.rooms.some(function (r) { return r.id === door.b; }) && door.a !== door.b;
    });
    d.viewpoints = (Array.isArray(data.viewpoints) ? data.viewpoints : []).map(function (v, i) {
      v = v || {};
      return {
        id: String(v.id || ('v' + (i + 1))),
        room: String(v.room || (d.rooms[0] && d.rooms[0].id) || ''),
        name: String(v.name || 'Viewpoint ' + (i + 1)),
        photo: typeof v.photo === 'string' ? v.photo : '',
        w: num(v.w, 0), h: num(v.h, 0),
        alt: String(v.alt || ''), note: String(v.note || ''),
        x: num(v.x, 0), y: num(v.y, 0), facing: num(v.facing, 0),
        hotspots: (Array.isArray(v.hotspots) ? v.hotspots : []).map(function (h, j) {
          h = h || {};
          return {
            id: String(h.id || ('h' + (i + 1) + '_' + (j + 1))),
            kind: h.kind === 'note' ? 'note' : 'door',
            x: clamp(num(h.x, 50), 0, 100), y: clamp(num(h.y, 50), 0, 100),
            label: String(h.label || ''), to: String(h.to || ''), text: String(h.text || '')
          };
        })
      };
    }).filter(function (v) {
      return v.room && d.rooms.some(function (r) { return r.id === v.room; });
    });
    return d;
  }

  function room(id) { return PLAN.roomById(state, id); }
  function vp(id) {
    for (var i = 0; i < state.viewpoints.length; i++) if (state.viewpoints[i].id === id) return state.viewpoints[i];
    return null;
  }
  function hs(hsId) {
    var v = vp(selVp);
    if (!v) return null;
    for (var i = 0; i < v.hotspots.length; i++) if (v.hotspots[i].id === hsId) return v.hotspots[i];
    return null;
  }
  function vpLabel(v) {
    var r = room(v.room);
    var rn = r ? (r.name || 'Room') : '';
    var vn = v.name || 'Stop';
    if (!rn || rn === vn) return vn;
    return rn + ' — ' + vn;
  }

  /* ---------- draft save ---------- */
  function save() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (err) { /* storage full or private mode */ }
    }, 350);
  }
  function loadDraft() {
    try {
      var raw = null;
      try { raw = localStorage.getItem(STORE); } catch (err) { raw = null; }
      if (!raw) return null;
      return norm(JSON.parse(raw));
    } catch (err) { return null; }
  }

  /* ---------- checks ---------- */
  function doorIssue(door) {
    var a = room(door.a), b = room(door.b);
    if (!a || !b) return 'Choose two rooms.';
    if (a === b) return 'Choose two different rooms.';
    if (!PLAN.sharedEdge(a, b)) return 'These rooms do not touch. Move them on the plan until they share a wall.';
    return '';
  }

  function validate() {
    var errors = [], warns = [];
    if (!state.listing.title.trim()) errors.push('Add a listing title in Step 1.');
    if (!state.rooms.length) errors.push('Add at least one room in Step 2.');
    if (!state.viewpoints.length) errors.push('Add at least one photo stop in Step 3.');
    state.rooms.forEach(function (r) { if (!String(r.name || '').trim()) errors.push('A room has no name.'); });
    state.doors.forEach(function (door) {
      var issue = doorIssue(door);
      if (issue) errors.push('Door "' + (door.label || 'door') + '": ' + issue);
    });
    state.rooms.forEach(function (r) {
      if (!state.viewpoints.some(function (v) { return v.room === r.id; })) {
        warns.push('Room "' + r.name + '" has no photo stop yet. It shows in the plan and the 3D house, but there is no photo for it.');
      }
    });
    state.viewpoints.forEach(function (v) {
      if (!v.photo) errors.push('Stop "' + (v.name || 'untitled') + '" has no photo yet.');
      if (!String(v.name || '').trim()) warns.push('A stop has no name.');
      if (!state.rooms.some(function (r) { return r.id === v.room; })) errors.push('Stop "' + v.name + '" is not in a room.');
      (v.hotspots || []).forEach(function (h) {
        if (h.kind === 'door') {
          if (!state.viewpoints.some(function (t) { return t.id === h.to; })) {
            errors.push('Door pin "' + (h.label || 'door pin') + '" in "' + v.name + '" does not open to a stop.');
          } else if (h.to === v.id) {
            warns.push('Door pin "' + (h.label || 'door pin') + '" in "' + v.name + '" leads back to the same stop.');
          }
        } else if (!String(h.text || '').trim()) {
          warns.push('Note pin "' + (h.label || 'note') + '" in "' + v.name + '" has no note text.');
        }
      });
    });
    return { errors: errors, warns: warns };
  }

  function showIssue(list) {
    var el = q('[data-issue]');
    if (!el) return;
    if (!list || !list.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = list.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
    try { el.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ignore */ }
  }
  function exportCheck() {
    var res = validate();
    if (res.errors.length) { showIssue(res.errors); return false; }
    showIssue(null);
    return true;
  }

  /* ---------- small html helpers ---------- */
  function fld(label, attrs, value, type, hint) {
    var control;
    if (type === 'textarea') {
      control = '<textarea rows="2" ' + attrs + '>' + esc(value) + '</textarea>';
    } else {
      control = '<input type="' + (type || 'text') + '" ' + attrs + ' value="' + esc(value) + '">';
    }
    return '<label class="b-field"><span>' + esc(label) + '</span>' + control +
      (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>';
  }

  function stepNav(back, nextLabel) {
    return '<p class="b-navline">' +
      (back ? '<button type="button" class="b-btn" data-step="' + back + '">Back</button>' : '<span></span>') +
      (nextLabel ? '<button type="button" class="b-btn b-btn-primary" data-step="' + (step + 1) + '">' + esc(nextLabel) + '</button>' : '') +
      '</p>';
  }

  /* ---------- step 1: listing ---------- */
  function renderStep1() {
    var L = state.listing;
    var panel = q('[data-panel="1"]');
    if (!panel) return;
    panel.innerHTML =
      '<div class="b-head"><p class="b-eyebrow">Step 1 of 4</p><h1>Listing details</h1>' +
      '<p>These words show at the top and bottom of the tour. Use only details the seller and agent have approved.</p></div>' +
      '<div class="b-card"><div class="b-form2">' +
      fld('Listing title', 'data-listing="title" placeholder="142 Maple Hollow Road"', L.title) +
      fld('Address', 'data-listing="address" placeholder="142 Maple Hollow Road, Calhoun, Georgia"', L.address) +
      fld('Price', 'data-listing="price" placeholder="$289,900"', L.price) +
      fld('Facts line', 'data-listing="facts" placeholder="3 bedrooms · 2 bathrooms · 1,720 sq ft"', L.facts) +
      '</div>' +
      fld('Badge at the top of the tour', 'data-listing="badge" placeholder="Leave empty for a real listing"', L.badge, 'text',
        'Use "SAMPLE DEMO — NOT A REAL LISTING" only for a demo listing. Leave it empty for a real listing.') +
      fld('Disclosure / footnote', 'data-listing="footnote" placeholder="Who supplied the photos, any limits, anything the buyer should know"', L.footnote, 'textarea') +
      fld('Note under the floor plan', 'data-listing="planNote" placeholder="Simple plan from the listing details, not to scale."', L.planNote) +
      '</div>' +
      '<p class="b-navline"><span class="b-tip">Your work saves in this browser. Use <b>Save project</b> at the top to keep a file copy.</span>' +
      '<button type="button" class="b-btn b-btn-primary" data-step="2">Next: rooms and doors</button></p>';
  }

  /* ---------- step 2: rooms and doors ---------- */
  function renderBplan() {
    var el = q('[data-bplan]');
    if (!el) return;
    PLAN.renderPlan(el, state, {});
    if (selRoom) {
      var g = el.querySelector('.pl-room[data-room="' + selRoom + '"]');
      if (g) g.classList.add('is-sel');
    }
  }

  function renderStep2() {
    var panel = q('[data-panel="2"]');
    if (!panel) return;
    if (!selRoom || !room(selRoom)) selRoom = state.rooms[0] ? state.rooms[0].id : null;

    var roomsHtml = state.rooms.map(function (r) {
      var sel = r.id === selRoom;
      return '<div class="b-item' + (sel ? ' is-sel' : '') + '" data-room-id="' + esc(r.id) + '">' +
        '<div class="b-item-title"><button type="button" class="b-namebtn" data-act="pick-room" data-id="' + esc(r.id) + '">' + esc(r.name || 'Room') + '</button>' +
        '<button type="button" class="b-link" data-act="del-room" data-id="' + esc(r.id) + '">Remove</button></div>' +
        '<div class="b-form3">' +
        fld('Name', 'data-room-field="name" placeholder="Living room"', r.name) +
        fld('Width', 'data-room-field="w" step="5" min="20"', r.w, 'number') +
        fld('Depth', 'data-room-field="d" step="5" min="20"', r.d, 'number') +
        fld('X on plan', 'data-room-field="x" step="5"', r.x, 'number') +
        fld('Y on plan', 'data-room-field="y" step="5"', r.y, 'number') +
        '</div>' +
        '<label class="b-check"><input type="checkbox" data-room-field="outdoor"' + (r.outdoor ? ' checked' : '') + '> Outdoor space (garden, patio, deck)</label>' +
        '</div>';
    }).join('');

    var doorsHtml = state.doors.map(function (d) {
      function opts(cur) {
        return state.rooms.map(function (r) {
          return '<option value="' + esc(r.id) + '"' + (r.id === cur ? ' selected' : '') + '>' + esc(r.name || 'Room') + '</option>';
        }).join('');
      }
      var issue = doorIssue(d);
      return '<div class="b-item" data-door-id="' + esc(d.id) + '">' +
        '<div class="b-item-title"><span>' + esc(d.label || 'Door') + '</span>' +
        '<button type="button" class="b-link" data-act="del-door" data-id="' + esc(d.id) + '">Remove</button></div>' +
        '<div class="b-form2">' +
        fld('Label (for your reference)', 'data-door-field="label" placeholder="Front door"', d.label) +
        fld('Width on plan', 'data-door-field="width" step="2" min="10" max="200"', d.width, 'number') +
        '<label class="b-field"><span>Room A</span><select data-door-field="a">' + opts(d.a) + '</select></label>' +
        '<label class="b-field"><span>Room B</span><select data-door-field="b">' + opts(d.b) + '</select></label>' +
        '</div>' +
        '<label class="b-field"><span>Position along the shared wall: <b>' + Math.round(d.at * 100) + '%</b></span>' +
        '<input type="range" min="0" max="1" step="0.02" data-door-field="at" value="' + d.at + '"></label>' +
        (issue ? '<p class="b-warn">' + esc(issue) + '</p>' : '<p class="b-ok">Rooms touch. This door cuts an opening in their shared wall.</p>') +
        '</div>';
    }).join('');

    panel.innerHTML =
      '<div class="b-head"><p class="b-eyebrow">Step 2 of 4</p><h1>Rooms and doors</h1>' +
      '<p>List the rooms and outdoor spaces exactly as the real home has them. The plan is built from your own room list, not from a scan. Drag rooms on the plan to move them. Rooms must touch before you can add a door between them.</p></div>' +
      '<div class="b-cols"><div class="b-col">' +
      '<div class="b-card"><div class="b-card-head"><h2>Rooms</h2><button type="button" class="b-btn" data-act="add-room">Add room</button></div>' +
      '<p class="b-tip">Add only spaces that exist in the real home. Do not add, split or merge rooms to make the plan look fuller.</p>' +
      '<div class="b-list">' + (roomsHtml || '<p class="b-empty">No rooms yet. Click <b>Add room</b>.</p>') + '</div></div>' +
      '<div class="b-card"><div class="b-card-head"><h2>Doors</h2><button type="button" class="b-btn" data-act="add-door"' + (state.rooms.length < 2 ? ' disabled' : '') + '>Add door</button></div>' +
      '<p class="b-tip">Add only real doorways or open passages. A door cuts an opening in the wall between two rooms that touch.</p>' +
      '<div class="b-list">' + (doorsHtml || '<p class="b-empty">No doors yet.</p>') + '</div></div>' +
      '</div><div class="b-col"><div class="b-card b-sticky"><h2>Plan preview</h2><div class="b-plan" data-bplan></div>' +
      '<p class="b-tip">Drag a room to move it. Bronze marks doorways. The dashed outline marks the room selected for editing.</p>' +
      '<label class="b-field b-field-inline"><span>Wall height (plan units)</span><input type="number" data-plan-field="wallHeight" step="2" min="20" max="240" value="' + esc(state.plan.wallHeight) + '"></label>' +
      '</div></div></div>' +
      stepNav(1, 'Next: viewpoints');
    renderBplan();
  }

  /* ---------- step 3: viewpoints and door links ---------- */
  function vposText(v) {
    return 'Position on plan: ' + Math.round(v.x) + ', ' + Math.round(v.y) + ' · Facing: ' + Math.round(num(v.facing, 0)) + '°';
  }

  function renderVplan() {
    var el = q('[data-vplan]');
    if (!el) return;
    var v = vp(selVp);
    if (!v) return;
    PLAN.renderPlan(el, state, { marker: { x: num(v.x, 0), y: num(v.y, 0), facing: num(v.facing, 0) } });
    var g = el.querySelector('.pl-room[data-room="' + v.room + '"]');
    if (g) g.classList.add('is-sel');
  }
  function updateVpos() {
    var v = vp(selVp);
    var el = q('[data-vpos]');
    if (v && el) el.textContent = vposText(v);
  }
  function updateSelPins() {
    var photo = q('[data-bphoto]');
    if (photo) {
      [].forEach.call(photo.querySelectorAll('.b-pin'), function (p) {
        p.classList.toggle('is-sel', p.getAttribute('data-pin-id') === selHs);
      });
    }
    qa('[data-hs-id]').forEach(function (row) {
      row.classList.toggle('is-sel', row.getAttribute('data-hs-id') === selHs);
    });
  }

  function vpEditor() {
    var v = vp(selVp);
    if (!v) return '';
    var roomOpts = state.rooms.map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (r.id === v.room ? ' selected' : '') + '>' + esc(r.name || 'Room') + '</option>';
    }).join('');

    var photoHtml;
    if (v.photo) {
      var pins = v.hotspots.map(function (h) {
        return '<button type="button" class="b-pin' + (h.id === selHs ? ' is-sel' : '') +
          (h.kind === 'note' ? ' is-note' : '') + (h.x > 62 ? ' is-left' : '') +
          '" data-pin-id="' + esc(h.id) + '" style="left:' + h.x + '%;top:' + h.y + '%">' +
          '<span class="t-pin-dot" aria-hidden="true">' + (h.kind === 'note' ? 'i' : '&#8594;') + '</span>' +
          '<span class="t-pin-label">' + esc(h.label || (h.kind === 'note' ? 'Note' : 'Next room')) + '</span></button>';
      }).join('');
      photoHtml = '<div class="b-photo" data-bphoto style="aspect-ratio:' + (v.w && v.h ? v.w + ' / ' + v.h : '4 / 3') + '">' +
        '<img src="' + esc(v.photo) + '" alt="" draggable="false"><div class="b-pins">' + pins + '</div></div>' +
        '<p class="b-tip">Click the photo to place the selected pin, or drag a pin. A door pin (arrow) moves to another stop. A note pin (i) shows a short note.</p>' +
        '<p><button type="button" class="b-btn" data-act="choose-photo">Replace photo</button></p>';
    } else {
      photoHtml = '<div class="b-drop"><p>No photo yet.</p>' +
        '<p><button type="button" class="b-btn b-btn-primary" data-act="choose-photo">Choose photo</button></p>' +
        '<p class="b-tip">JPG, PNG or WebP. Use only photos you own or have written permission to use. No HEIC.</p></div>';
    }

    var hsRows = v.hotspots.map(function (h) {
      var isDoor = h.kind === 'door';
      var targetOpts = state.viewpoints.filter(function (t) { return t.id !== v.id; }).map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (t.id === h.to ? ' selected' : '') + '>' + esc(vpLabel(t)) + '</option>';
      }).join('');
      var bad = isDoor && !state.viewpoints.some(function (t) { return t.id === h.to; });
      return '<div class="b-hs' + (h.id === selHs ? ' is-sel' : '') + '" data-hs-id="' + esc(h.id) + '">' +
        '<div class="b-item-title"><span>' + (isDoor ? 'Door pin' : 'Note pin') + ' · ' + Math.round(h.x) + '% / ' + Math.round(h.y) + '%</span>' +
        '<button type="button" class="b-link" data-act="del-hs" data-id="' + esc(h.id) + '">Remove</button></div>' +
        fld('Label on photo', 'data-hs-field="label" placeholder="' + (isDoor ? 'Front door' : 'Stairs') + '"', h.label) +
        (isDoor
          ? '<label class="b-field"><span>Moves to</span><select data-hs-field="to"><option value="">Choose a stop...</option>' + targetOpts + '</select></label>' +
            (bad ? '<p class="b-warn">Choose the stop this door opens into.</p>' : '')
          : fld('Note text', 'data-hs-field="text" placeholder="Short note the buyer sees when they tap the pin"', h.text)) +
        '</div>';
    }).join('');

    return '<div class="b-card">' +
      '<div class="b-card-head"><h2 data-vp-title>' + esc(v.name || 'Viewpoint') + '</h2>' +
      '<button type="button" class="b-link" data-act="del-vp">Remove stop</button></div>' +
      '<div class="b-editor"><div class="b-editor-photo">' + photoHtml + '</div>' +
      '<div class="b-editor-fields">' +
      '<div class="b-form2">' +
      '<label class="b-field"><span>Room</span><select data-vp-field="room">' + roomOpts + '</select></label>' +
      fld('Stop name', 'data-vp-field="name" placeholder="Living room & kitchen"', v.name) +
      '</div>' +
      fld('Photo description (for screen readers)', 'data-vp-field="alt" placeholder="Living room with a grey sofa and the kitchen behind"', v.alt) +
      fld('Caption under the photo', 'data-vp-field="note" placeholder="What the buyer is looking at, in one or two short lines."', v.note, 'textarea') +
      '<p class="b-tip">Where did the camera stand for this photo? Drag the bronze dot on the plan, and set the way the camera faced.</p>' +
      '<div class="b-plan b-vplan" data-vplan></div>' +
      '<p class="b-vpos" data-vpos>' + esc(vposText(v)) + '</p>' +
      '<label class="b-field"><span>Facing: <b data-vface>' + Math.round(num(v.facing, 0)) + '°</b> (0° = toward the top of the plan)</span>' +
      '<input type="range" data-vp-field="facing" min="0" max="359" step="5" value="' + Math.round(num(v.facing, 0)) + '"></label>' +
      '<div class="b-hs-tools"><h3>Pins on this photo</h3><span>' +
      '<button type="button" class="b-btn" data-act="add-door-link"' + (v.photo ? '' : ' disabled') + '>Add door link</button> ' +
      '<button type="button" class="b-btn" data-act="add-note"' + (v.photo ? '' : ' disabled') + '>Add note pin</button></span></div>' +
      '<div class="b-list">' + (hsRows || '<p class="b-empty">No pins yet. A stop with no pins is fine; the side arrows and room buttons still move through the tour.</p>') + '</div>' +
      '</div></div></div>';
  }

  function renderStep3() {
    var panel = q('[data-panel="3"]');
    if (!panel) return;
    if (!state.rooms.length) {
      panel.innerHTML = '<div class="b-head"><p class="b-eyebrow">Step 3 of 4</p><h1>Viewpoints and door links</h1></div>' +
        '<div class="b-card"><p class="b-empty">Add at least one room in Step 2 first.</p>' + stepNav(2, '') + '</div>';
      return;
    }
    if (!selVp || !vp(selVp)) selVp = state.viewpoints[0] ? state.viewpoints[0].id : null;

    var listHtml = state.rooms.map(function (r) {
      var vlist = state.viewpoints.filter(function (v) { return v.room === r.id; });
      return '<div class="b-group"><p class="b-group-name">' + esc(r.name || 'Room') + '</p>' +
        (vlist.length ? vlist.map(function (v) {
          return '<button type="button" class="b-pick' + (v.id === selVp ? ' is-sel' : '') + '" data-act="pick-vp" data-id="' + esc(v.id) + '">' +
            (v.photo ? '<img src="' + esc(v.photo) + '" alt="">' : '<span class="b-noimg">No photo</span>') +
            '<span>' + esc(v.name || 'Stop') + '</span></button>';
        }).join('') : '<p class="b-empty">No photo stop yet.</p>') + '</div>';
    }).join('');

    panel.innerHTML =
      '<div class="b-head"><p class="b-eyebrow">Step 3 of 4</p><h1>Viewpoints and door links</h1>' +
      '<p>A viewpoint is one photo taken from one spot. Add a viewpoint for each photo. Put a door pin only on a real door or opening that you can see in the photo.</p></div>' +
      '<div class="b-cols b-cols-3"><div class="b-col"><div class="b-card"><div class="b-card-head"><h2>Stops</h2>' +
      '<button type="button" class="b-btn" data-act="add-vp">Add stop</button></div>' + listHtml + '</div></div>' +
      '<div class="b-col b-col-wide">' + (selVp ? vpEditor() : '<div class="b-card"><p class="b-empty">No stops yet. Click <b>Add stop</b>.</p></div>') + '</div></div>' +
      stepNav(2, 'Next: check and export');
    if (selVp) renderVplan();
  }

  /* ---------- step 4: check and export ---------- */
  function renderStep4() {
    var panel = q('[data-panel="4"]');
    if (!panel) return;
    var res = validate();
    var pins = 0;
    state.viewpoints.forEach(function (v) { pins += v.hotspots.length; });
    var photos = state.viewpoints.filter(function (v) { return v.photo; }).length;
    panel.innerHTML =
      '<div class="b-head"><p class="b-eyebrow">Step 4 of 4</p><h1>Check and export</h1>' +
      '<p>Open the preview. Compare every room and every door pin with the real photos. Then download the tour.</p></div>' +
      '<div class="b-cols"><div class="b-col">' +
      '<div class="b-card"><h2>Check results</h2>' +
      (res.errors.length
        ? '<p class="b-sub">Fix these before export:</p><ul class="b-issues">' + res.errors.map(function (x) { return '<li class="b-warn">' + esc(x) + '</li>'; }).join('') + '</ul>'
        : '<p class="b-ok">No blocking problems. You can export.</p>') +
      (res.warns.length
        ? '<p class="b-sub">Notes (not blocking):</p><ul class="b-issues">' + res.warns.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
        : '') +
      '</div>' +
      '<div class="b-card"><h2>Export</h2>' +
      '<p class="b-tip">The tour is one HTML file with the photos inside. It works offline, by double-click, or uploaded to any web host. No account, no subscription.</p>' +
      '<p class="b-btnrow"><button type="button" class="b-btn" data-act="preview">Preview tour</button>' +
      '<button type="button" class="b-btn b-btn-primary" data-act="download">Download tour HTML</button></p>' +
      '<p class="b-btnrow"><button type="button" class="b-btn" data-act="save">Save project file</button>' +
      '<button type="button" class="b-btn" data-act="load">Load project file</button>' +
      '<button type="button" class="b-link" data-act="clear-draft">Start over (clear this browser draft)</button></p>' +
      '</div></div><div class="b-col">' +
      '<div class="b-card"><h2>Summary</h2><ul class="b-sum">' +
      '<li><b>' + state.rooms.length + '</b> rooms</li>' +
      '<li><b>' + state.doors.length + '</b> doors</li>' +
      '<li><b>' + state.viewpoints.length + '</b> photo stops</li>' +
      '<li><b>' + pins + '</b> pins</li>' +
      '<li><b>' + photos + '</b> photos added</li></ul></div>' +
      '<div class="b-card"><h2>Before you send a real listing</h2><ul class="b-checklist">' +
      '<li>Every room in the tour exists in the real home.</li>' +
      '<li>No walls, rooms, doors or features are added, moved or missing.</li>' +
      '<li>Every door pin sits on a real door or opening in the photo.</li>' +
      '<li>Every photo is of this listing and you have written permission to use it.</li>' +
      '<li>The badge is empty for a real listing. Use SAMPLE DEMO only for a demo.</li>' +
      '<li>You opened the preview and checked every stop and the 3D house.</li></ul></div>' +
      '</div></div>' +
      stepNav(3, '');
  }

  /* ---------- navigation and render ---------- */
  function goStep(n) {
    step = clamp(Number(n) || 1, 1, 4);
    qa('[data-step]').forEach(function (b) {
      if (b.closest('.b-top')) {
        var on = Number(b.getAttribute('data-step')) === step;
        b.classList.toggle('is-on', on);
        if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      }
    });
    qa('[data-panel]').forEach(function (p) { p.hidden = Number(p.getAttribute('data-panel')) !== step; });
    render();
    try { window.scrollTo(0, 0); } catch (err) { /* ignore */ }
  }
  function render() {
    if (step === 1) renderStep1();
    else if (step === 2) renderStep2();
    else if (step === 3) renderStep3();
    else renderStep4();
  }

  /* ---------- actions ---------- */
  function addRoom() {
    var bottom = 0;
    state.rooms.forEach(function (r) { bottom = Math.max(bottom, r.y + r.d); });
    var r = {
      id: uid('r', state.rooms),
      name: 'Room ' + (state.rooms.length + 1),
      x: 40, y: state.rooms.length ? bottom : 40, w: 180, d: 120, outdoor: false
    };
    state.rooms.push(r);
    selRoom = r.id;
    showIssue(null); save(); renderStep2();
  }

  function pickDoorPair() {
    var a = (selRoom && room(selRoom)) ? selRoom : (state.rooms[0] && state.rooms[0].id);
    var others = state.rooms.filter(function (r) { return r.id !== a; });
    var touching = others.filter(function (r) { return PLAN.sharedEdge(room(a), r); });
    var b = (touching[0] || others[0] || {}).id || '';
    return { a: a, b: b };
  }

  function addDoor() {
    if (state.rooms.length < 2) return;
    var pair = pickDoorPair();
    state.doors.push({ id: uid('d', state.doors), a: pair.a, b: pair.b, at: 0.5, width: 34, label: 'Door' });
    showIssue(null); save(); renderStep2();
  }

  function delRoom(id) {
    var r = room(id);
    if (!r) return;
    var vIds = state.viewpoints.filter(function (v) { return v.room === id; }).map(function (v) { return v.id; });
    var msg = 'Remove "' + (r.name || 'room') + '" from the plan?' +
      (vIds.length ? ' This also removes ' + vIds.length + ' photo stop' + (vIds.length > 1 ? 's' : '') + '.' : '');
    if (!window.confirm(msg)) return;
    state.rooms = state.rooms.filter(function (x) { return x.id !== id; });
    state.doors = state.doors.filter(function (d) { return d.a !== id && d.b !== id; });
    state.viewpoints = state.viewpoints.filter(function (v) { return v.room !== id; });
    state.viewpoints.forEach(function (v) {
      v.hotspots = v.hotspots.filter(function (h) { return !(h.kind === 'door' && vIds.indexOf(h.to) >= 0); });
    });
    if (selRoom === id) selRoom = state.rooms[0] ? state.rooms[0].id : null;
    if (vIds.indexOf(selVp) >= 0) { selVp = state.viewpoints[0] ? state.viewpoints[0].id : null; selHs = null; }
    showIssue(null); save(); renderStep2();
  }

  function addVp() {
    var empty = state.rooms.filter(function (r) {
      return !state.viewpoints.some(function (v) { return v.room === r.id; });
    });
    var curRoom = (selVp && vp(selVp)) ? vp(selVp).room : '';
    var roomId = empty.length
      ? empty[0].id
      : (curRoom || ((selRoom && room(selRoom)) ? selRoom : (state.rooms[0] && state.rooms[0].id)));
    var r = room(roomId);
    if (!r) return;
    var v = {
      id: uid('v', state.viewpoints), room: roomId,
      name: 'Stop ' + (state.viewpoints.length + 1),
      photo: '', w: 0, h: 0, alt: '', note: '',
      x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.d / 2), facing: 0,
      hotspots: []
    };
    state.viewpoints.push(v);
    selVp = v.id; selHs = null;
    showIssue(null); save(); renderStep3();
  }

  function delVp() {
    var v = vp(selVp);
    if (!v) return;
    if (!window.confirm('Remove the stop "' + (v.name || 'stop') + '"? Door links in other stops that point to it are removed too.')) return;
    state.viewpoints = state.viewpoints.filter(function (x) { return x.id !== v.id; });
    state.viewpoints.forEach(function (x) {
      x.hotspots = x.hotspots.filter(function (h) { return !(h.kind === 'door' && h.to === v.id); });
    });
    selVp = state.viewpoints[0] ? state.viewpoints[0].id : null;
    selHs = null;
    showIssue(null); save(); renderStep3();
  }

  function addDoorLink() {
    var v = vp(selVp);
    if (!v) return;
    if (!v.photo) { showIssue(['Add a photo to this stop first.']); return; }
    var target = state.viewpoints.filter(function (x) { return x.id !== v.id; })[0];
    if (!target) { showIssue(['Add a second photo stop first. A door link needs a stop to open into.']); return; }
    showIssue(null);
    var h = {
      id: uid('h', v.hotspots), kind: 'door', x: 50, y: 50,
      label: target.name || 'Next room', to: target.id, text: ''
    };
    v.hotspots.push(h);
    selHs = h.id;
    save(); renderStep3();
  }

  function addNote() {
    var v = vp(selVp);
    if (!v) return;
    if (!v.photo) { showIssue(['Add a photo to this stop first.']); return; }
    showIssue(null);
    var h = { id: uid('h', v.hotspots), kind: 'note', x: 50, y: 50, label: 'Note', to: '', text: '' };
    v.hotspots.push(h);
    selHs = h.id;
    save(); renderStep3();
  }

  function delHs(id) {
    var v = vp(selVp);
    if (!v) return;
    v.hotspots = v.hotspots.filter(function (h) { return h.id !== id; });
    if (selHs === id) selHs = null;
    save(); renderStep3();
  }

  /* ---------- export ---------- */
  function noscriptHtml(data) {
    var l = data.listing || {};
    var items = (data.viewpoints || []).filter(function (v) { return v && v.photo; }).map(function (v) {
      return '<figure><img src="' + esc(v.photo) + '" alt="' + esc(v.alt || v.name || '') + '">' +
        '<figcaption><b>' + esc(v.name || '') + '</b>' + esc(v.note || '') + '</figcaption></figure>';
    }).join('\n');
    return '<noscript><div class="t-noscript"><p class="t-noscript-note">' +
      (l.badge ? '<b>' + esc(l.badge) + '.</b> ' : '') + esc(l.footnote || '') +
      ' The interactive tour needs JavaScript; the photos are below.</p>' +
      '<div class="t-noscript-grid">' + items + '</div></div></noscript>';
  }
  function safeScript(s) { return String(s).replace(/<\/script/gi, '<\\/script'); }

  function buildTourHtml() {
    var data = JSON.parse(JSON.stringify(state));
    data.version = 1;
    data.plan = { width: 640, height: 480, wallHeight: clamp(num(state.plan.wallHeight, 64), 20, 240) };
    var title = String(data.listing.title || 'Walkthrough').trim() || 'Walkthrough';
    var desc = 'Walkthrough of ' + (String(data.listing.address || title).trim()) + '. ' +
      (data.listing.facts || '') + (data.listing.price ? ' ' + data.listing.price + '.' : '') +
      ' Move through the rooms with the photo tour, or see the whole layout in the 3D house view.';
    var html = String(EXP.shell || '');
    html = html.replace('__TITLE__', function () { return esc(title + ' — Walkthrough'); });
    html = html.replace('__DESC__', function () { return esc(desc); });
    html = html.replace('__NOSCRIPT__', function () { return noscriptHtml(data); });
    html = html.replace('/*__TOUR_CSS__*/', function () { return EXP.tourCss || ''; });
    html = html.replace('/*__PLAN_JS__*/', function () { return safeScript(EXP.planJs || ''); });
    html = html.replace('/*__THREE_JS__*/', function () { return safeScript(EXP.threeJs || ''); });
    html = html.replace('/*__DOLLHOUSE_JS__*/', function () { return safeScript(EXP.dollhouseJs || ''); });
    html = html.replace('/*__TOUR_JS__*/', function () { return safeScript(EXP.tourJs || ''); });
    html = html.replace('__TOUR_DATA__', function () { return JSON.stringify(data).replace(/</g, '\\u003c'); });
    return html;
  }

  function slug() {
    var s = String(state.listing.title || 'listing').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'listing';
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function preview() {
    if (!exportCheck()) return;
    var url = URL.createObjectURL(new Blob([buildTourHtml()], { type: 'text/html' }));
    var w = window.open(url, '_blank');
    if (!w) {
      showIssue(['The browser blocked the preview window. Allow pop-ups for this page, or use "Download tour HTML" and open the file.']);
    }
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
  }

  function saveProject() {
    download(slug() + '-project.json', JSON.stringify(state, null, 2), 'application/json');
  }

  function preparePhoto(file, done) {
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type || '')) {
      done(new Error('That file is not a JPG, PNG or WebP image. Use JPG, PNG or WebP (no HEIC).'));
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) { done(new Error('That image could not be read. Try a JPG or PNG.')); return; }
      var s = Math.min(1, max / Math.max(w, h));
      w = Math.round(w * s); h = Math.round(h * s);
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var x = c.getContext('2d');
      x.fillStyle = '#FBF8F2'; x.fillRect(0, 0, w, h);
      try { x.drawImage(img, 0, 0, w, h); } catch (err) { /* ignore */ }
      var data = '';
      try { data = c.toDataURL('image/jpeg', 0.84); } catch (err) { data = ''; }
      if (!data || data.indexOf('data:image/') !== 0) { done(new Error('That image could not be prepared. Try a JPG or PNG.')); return; }
      done(null, { data: data, w: w, h: h });
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      done(new Error('That image could not be opened. Use JPG, PNG or WebP (no HEIC).'));
    };
    img.src = url;
  }

  function doAct(act, btn) {
    var id = btn.getAttribute('data-id');
    if (act === 'add-room') return addRoom();
    if (act === 'pick-room') { selRoom = id; return renderStep2(); }
    if (act === 'del-room') return delRoom(id);
    if (act === 'add-door') return addDoor();
    if (act === 'del-door') {
      state.doors = state.doors.filter(function (d) { return d.id !== id; });
      save(); return renderStep2();
    }
    if (act === 'pick-vp') { selVp = id; selHs = null; return renderStep3(); }
    if (act === 'add-vp') return addVp();
    if (act === 'del-vp') return delVp();
    if (act === 'choose-photo') {
      photoFor = selVp;
      var pf = q('[data-photo-file]');
      if (pf) { pf.value = ''; pf.click(); }
      return;
    }
    if (act === 'add-door-link') return addDoorLink();
    if (act === 'add-note') return addNote();
    if (act === 'del-hs') return delHs(id);
    if (act === 'preview') return preview();
    if (act === 'download') {
      if (!exportCheck()) return;
      download(slug() + '-tour.html', buildTourHtml(), 'text/html');
      return;
    }
    if (act === 'save') return saveProject();
    if (act === 'load') {
      var lf = q('[data-load-file]');
      if (lf) { lf.value = ''; lf.click(); }
      return;
    }
    if (act === 'clear-draft') {
      if (!window.confirm('Clear the saved draft in this browser and start over? Save the project file first if you want to keep it.')) return;
      try { localStorage.removeItem(STORE); } catch (err) { /* ignore */ }
      state = blank();
      selRoom = null; selVp = null; selHs = null;
      showIssue(null);
      return goStep(1);
    }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var stepBtn = t.closest('[data-step]');
    if (stepBtn) { goStep(stepBtn.getAttribute('data-step')); return; }
    var act = t.closest('[data-act]');
    if (act && !act.disabled) { doAct(act.getAttribute('data-act'), act); }
  });

  function onField(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.tagName === 'SELECT' && e.type !== 'change') return;
    var f;

    if (t.hasAttribute('data-listing')) {
      state.listing[t.getAttribute('data-listing')] = t.value;
      save();
      return;
    }
    if (t.hasAttribute('data-plan-field')) {
      state.plan.wallHeight = clamp(num(t.value, 64), 20, 240);
      save();
      return;
    }
    if (t.hasAttribute('data-room-field')) {
      var card = t.closest('[data-room-id]');
      var r = card ? room(card.getAttribute('data-room-id')) : null;
      if (!r) return;
      f = t.getAttribute('data-room-field');
      selRoom = r.id;
      if (f === 'name') {
        r.name = t.value;
        var nb = q('[data-act="pick-room"][data-id="' + r.id + '"]');
        if (nb) nb.textContent = t.value || 'Room';
        save();
      } else if (f === 'outdoor') {
        r.outdoor = t.checked;
        save(); renderBplan();
      } else {
        r[f] = (f === 'w' || f === 'd') ? Math.max(20, num(t.value, 20)) : num(t.value, 0);
        save(); renderBplan();
        if (e.type === 'change') renderStep2();
      }
      return;
    }
    if (t.hasAttribute('data-door-field')) {
      var dcard = t.closest('[data-door-id]');
      var d = null;
      if (dcard) {
        for (var i = 0; i < state.doors.length; i++) {
          if (state.doors[i].id === dcard.getAttribute('data-door-id')) { d = state.doors[i]; break; }
        }
      }
      if (!d) return;
      f = t.getAttribute('data-door-field');
      if (f === 'at') {
        d.at = clamp(num(t.value, 0.5), 0, 1);
        var bEl = t.parentNode ? t.parentNode.querySelector('b') : null;
        if (bEl) bEl.textContent = Math.round(d.at * 100) + '%';
        save(); renderBplan();
      } else if (f === 'width') {
        d.width = Math.max(8, num(t.value, 34));
        save(); renderBplan();
      } else if (f === 'label') {
        d.label = t.value;
        save();
      } else if (f === 'a' || f === 'b') {
        d[f] = t.value;
        save();
        if (e.type === 'change') renderStep2();
      }
      return;
    }
    if (t.hasAttribute('data-vp-field')) {
      var v = vp(selVp);
      if (!v) return;
      f = t.getAttribute('data-vp-field');
      if (f === 'facing') {
        v.facing = num(t.value, 0);
        var fv = q('[data-vface]');
        if (fv) fv.textContent = Math.round(v.facing) + '°';
        save(); renderVplan(); updateVpos();
      } else if (f === 'room') {
        v.room = t.value;
        var rm = room(v.room);
        if (rm) { v.x = Math.round(rm.x + rm.w / 2); v.y = Math.round(rm.y + rm.d / 2); }
        save(); renderStep3();
      } else {
        v[f] = t.value;
        save();
        if (f === 'name') {
          var h2 = q('[data-vp-title]');
          if (h2) h2.textContent = t.value || 'Viewpoint';
        }
      }
      return;
    }
    if (t.hasAttribute('data-hs-field')) {
      var row = t.closest('[data-hs-id]');
      if (!row) return;
      var h = hs(row.getAttribute('data-hs-id'));
      if (!h) return;
      f = t.getAttribute('data-hs-field');
      h[f] = t.value;
      save();
      if (f === 'label') {
        var pinEl = q('[data-pin-id="' + h.id + '"] .t-pin-label');
        if (pinEl) pinEl.textContent = t.value || (h.kind === 'note' ? 'Note' : 'Next room');
      }
      return;
    }
  }
  document.addEventListener('input', onField);
  document.addEventListener('change', onField);

  /* photo upload and project load */
  var photoInput = q('[data-photo-file]');
  if (photoInput) {
    photoInput.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      var targetId = photoFor;
      photoFor = null;
      if (!f || !targetId) return;
      preparePhoto(f, function (err, res) {
        if (err) { showIssue([err.message]); return; }
        var v = vp(targetId);
        if (!v) return;
        v.photo = res.data; v.w = res.w; v.h = res.h;
        if (!v.alt) v.alt = (v.name || 'Listing photo') + ' — listing photo';
        showIssue(null);
        save();
        renderStep3();
      });
    });
  }
  var loadInput = q('[data-load-file]');
  if (loadInput) {
    loadInput.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          if (!data || typeof data !== 'object' || !Array.isArray(data.rooms)) throw new Error('bad file');
          state = norm(data);
          selRoom = null;
          selVp = state.viewpoints[0] ? state.viewpoints[0].id : null;
          selHs = null;
          showIssue(null);
          save();
          goStep(1);
        } catch (err) {
          showIssue(['That file is not a MARQUE tour project (.json).']);
        }
      };
      reader.onerror = function () { showIssue(['Could not read that file.']); };
      reader.readAsText(f);
    });
  }

  /* ---------- plan dragging ---------- */
  function svgPointInv(inv, cx, cy) {
    try {
      var p = new DOMPoint(cx, cy).matrixTransform(inv);
      return { x: p.x, y: p.y };
    } catch (err) { return { x: 0, y: 0 }; }
  }

  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var bplan = t.closest('[data-bplan]');
    if (bplan) {
      var g = t.closest('.pl-room');
      if (!g) return;
      var r = room(g.getAttribute('data-room'));
      var svg = bplan.querySelector('svg');
      if (!r || !svg || !svg.getScreenCTM()) return;
      e.preventDefault();
      selRoom = r.id;
      [].forEach.call(bplan.querySelectorAll('.pl-room'), function (n) { n.classList.toggle('is-sel', n === g); });
      dragRoom = {
        id: r.id, g: g, ctmInv: svg.getScreenCTM().inverse(),
        sx: e.clientX, sy: e.clientY, ox: r.x, oy: r.y, moved: false
      };
      return;
    }

    var photo = t.closest('[data-bphoto]');
    if (photo) {
      var pinEl = t.closest('[data-pin-id]');
      if (pinEl) {
        var pinHs = hs(pinEl.getAttribute('data-pin-id'));
        if (!pinHs) return;
        e.preventDefault();
        selHs = pinHs.id;
        dragPin = {
          id: pinHs.id, el: pinEl, rect: photo.getBoundingClientRect(),
          moved: false
        };
        updateSelPins();
        return;
      }
      if (selHs) {
        var placeHs = hs(selHs);
        if (!placeHs) return;
        var pr = photo.getBoundingClientRect();
        if (!pr.width || !pr.height) return;
        placeHs.x = Math.round(clamp((e.clientX - pr.left) / pr.width * 100, 0, 100) * 10) / 10;
        placeHs.y = Math.round(clamp((e.clientY - pr.top) / pr.height * 100, 0, 100) * 10) / 10;
        save();
        renderStep3();
      }
      return;
    }

    var vplan = t.closest('[data-vplan]');
    if (vplan && selVp) {
      var v = vp(selVp);
      if (!v) return;
      var rm = room(v.room);
      var vsvg = vplan.querySelector('svg');
      if (!rm || !vsvg || !vsvg.getScreenCTM()) return;
      var ctmInv = vsvg.getScreenCTM().inverse();
      var p = svgPointInv(ctmInv, e.clientX, e.clientY);
      if (p.x < rm.x || p.x > rm.x + rm.w || p.y < rm.y || p.y > rm.y + rm.d) return;
      e.preventDefault();
      v.x = Math.round(clamp(p.x, rm.x + 4, rm.x + rm.w - 4));
      v.y = Math.round(clamp(p.y, rm.y + 4, rm.y + rm.d - 4));
      dragMarker = { ctmInv: ctmInv };
      renderVplan();
      updateVpos();
    }
  });

  document.addEventListener('pointermove', function (e) {
    if (dragRoom) {
      var dx = e.clientX - dragRoom.sx, dy = e.clientY - dragRoom.sy;
      if (!dragRoom.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
      dragRoom.moved = true;
      var r = room(dragRoom.id);
      if (!r) return;
      var p = svgPointInv(dragRoom.ctmInv, e.clientX, e.clientY);
      var p0 = svgPointInv(dragRoom.ctmInv, dragRoom.sx, dragRoom.sy);
      r.x = Math.round((dragRoom.ox + p.x - p0.x) / 5) * 5;
      r.y = Math.round((dragRoom.oy + p.y - p0.y) / 5) * 5;
      var rect = dragRoom.g.querySelector('rect'), text = dragRoom.g.querySelector('text');
      if (rect) { rect.setAttribute('x', r.x); rect.setAttribute('y', r.y); }
      if (text) { text.setAttribute('x', r.x + r.w / 2); text.setAttribute('y', r.y + r.d / 2); }
      return;
    }
    if (dragPin) {
      var h = hs(dragPin.id);
      if (!h) return;
      var pr = dragPin.rect;
      h.x = Math.round(clamp((e.clientX - pr.left) / pr.width * 100, 0, 100) * 10) / 10;
      h.y = Math.round(clamp((e.clientY - pr.top) / pr.height * 100, 0, 100) * 10) / 10;
      dragPin.moved = true;
      dragPin.el.style.left = h.x + '%';
      dragPin.el.style.top = h.y + '%';
      dragPin.el.classList.toggle('is-left', h.x > 62);
      return;
    }
    if (dragMarker) {
      var v = vp(selVp);
      if (!v) return;
      var rm = room(v.room);
      if (!rm) return;
      var qp = svgPointInv(dragMarker.ctmInv, e.clientX, e.clientY);
      v.x = Math.round(clamp(qp.x, rm.x + 4, rm.x + rm.w - 4));
      v.y = Math.round(clamp(qp.y, rm.y + 4, rm.y + rm.d - 4));
      renderVplan();
    }
  });

  function endDrag() {
    if (dragRoom) {
      dragRoom = null;
      save();
      renderStep2();
      return;
    }
    if (dragPin) {
      var moved = dragPin.moved;
      dragPin = null;
      save();
      if (moved) renderStep3();
      return;
    }
    if (dragMarker) {
      dragMarker = null;
      save();
      updateVpos();
    }
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  /* ---------- start ---------- */
  var draft = loadDraft();
  if (draft) state = draft;
  selVp = state.viewpoints[0] ? state.viewpoints[0].id : null;
  goStep(1);
})();
