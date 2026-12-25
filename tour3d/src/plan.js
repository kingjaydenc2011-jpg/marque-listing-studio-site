/* MARQUE walkthrough — shared plan helpers.
   Room geometry, shared walls, door gaps and the SVG floor plan.
   Used by the walkthrough player (3D house + plan) and by the builder. */
(function (root) {
  'use strict';

  var COLORS = ['#E8DCC5', '#DCCBB2', '#D5DFCC', '#D8DEE0', '#EAD9CB', '#DED6CF', '#E2D8C2'];
  var OUTDOOR = '#CBD7BB';
  var BG = '#FFFDF9';

  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function roomRect(room) {
    return { x: num(room.x, 0), y: num(room.y, 0), w: Math.max(1, num(room.w, 1)), d: Math.max(1, num(room.d, 1)) };
  }

  function roomById(data, id) {
    var list = (data && data.rooms) || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return null;
  }

  function roomColor(data, room) {
    if (room.color) return room.color;
    if (room.outdoor) return OUTDOOR;
    var i = (data.rooms || []).indexOf(room);
    return COLORS[(i < 0 ? 0 : i) % COLORS.length];
  }

  /* Find the wall two rooms share. Returns null when they do not touch. */
  function sharedEdge(a, b) {
    if (!a || !b || a === b) return null;
    var A = roomRect(a), B = roomRect(b), eps = 0.51;
    if (Math.abs((A.x + A.w) - B.x) <= eps || Math.abs(A.x - (B.x + B.w)) <= eps) {
      var x = Math.abs((A.x + A.w) - B.x) <= eps ? A.x + A.w : A.x;
      var s = Math.max(A.y, B.y), e = Math.min(A.y + A.d, B.y + B.d);
      if (e - s > 2) return { orient: 'v', coord: x, start: s, end: e };
    }
    if (Math.abs((A.y + A.d) - B.y) <= eps || Math.abs(A.y - (B.y + B.d)) <= eps) {
      var y = Math.abs((A.y + A.d) - B.y) <= eps ? A.y + A.d : A.y;
      var s2 = Math.max(A.x, B.x), e2 = Math.min(A.x + A.w, B.x + B.w);
      if (e2 - s2 > 2) return { orient: 'h', coord: y, start: s2, end: e2 };
    }
    return null;
  }

  /* Door gap on the shared wall, in plan coordinates. */
  function doorGap(data, door) {
    if (!door) return null;
    var a = roomById(data, door.a), b = roomById(data, door.b);
    var edge = sharedEdge(a, b);
    if (!edge) return null;
    var span = edge.end - edge.start;
    var w = Math.min(Math.max(8, num(door.width, 32)), span - 4);
    var c = edge.start + Math.min(1, Math.max(0, num(door.at, 0.5))) * span;
    var lo = Math.max(edge.start + 1, c - w / 2), hi = Math.min(edge.end - 1, c + w / 2);
    return { orient: edge.orient, coord: edge.coord, lo: lo, hi: hi, mid: (lo + hi) / 2, edge: edge };
  }

  /* Split a room name into one or two lines that fit the room box. */
  function splitLabel(name) {
    var label = String(name || '').trim() || 'Room';
    if (label.length <= 10) return [label];
    var words = label.split(/\s+/);
    if (words.length < 2) return [label];
    var best = 1, bestDiff = Infinity;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(' ').length;
      var b = words.slice(i).join(' ').length;
      var diff = Math.abs(a - b);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
  }

  function bounds(data) {
    var b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    ((data && data.rooms) || []).forEach(function (room) {
      var R = roomRect(room);
      b.x0 = Math.min(b.x0, R.x); b.y0 = Math.min(b.y0, R.y);
      b.x1 = Math.max(b.x1, R.x + R.w); b.y1 = Math.max(b.y1, R.y + R.d);
    });
    if (!isFinite(b.x0)) b = { x0: 0, y0: 0, x1: 640, y1: 480 };
    return b;
  }

  /* The "you are here" marker and view cone. facing 0 = toward the top of the plan. */
  function markerSvg(m) {
    var x = num(m.x, 0), y = num(m.y, 0), f = num(m.facing, 0) * Math.PI / 180;
    var len = 58, half = Math.PI / 6;
    function pt(a) { return r2(x + Math.sin(a) * len) + ',' + r2(y - Math.cos(a) * len); }
    return '<g class="pl-you" aria-hidden="true">' +
      '<path class="pl-cone" d="M' + r2(x) + ',' + r2(y) + ' L' + pt(f - half) + ' A' + len + ',' + len + ' 0 0 1 ' + pt(f + half) + ' Z"></path>' +
      '<circle class="pl-dot-halo" cx="' + r2(x) + '" cy="' + r2(y) + '" r="11"></circle>' +
      '<circle class="pl-dot" cx="' + r2(x) + '" cy="' + r2(y) + '" r="6"></circle></g>';
  }

  /* SVG floor plan. opts: currentRoomId, currentId, marker {x,y,facing}. */
  function renderPlan(el, data, opts) {
    opts = opts || {};
    var b = bounds(data);
    var pad = 26;
    var vx = b.x0 - pad, vy = b.y0 - pad, vw = (b.x1 - b.x0) + pad * 2, vh = (b.y1 - b.y0) + pad * 2;
    var out = [];
    out.push('<svg class="pl-svg" viewBox="' + r2(vx) + ' ' + r2(vy) + ' ' + r2(vw) + ' ' + r2(vh) + '" role="img" aria-label="Floor plan of this walkthrough">');
    out.push('<title>Floor plan</title>');
    ((data && data.rooms) || []).forEach(function (room) {
      var R = roomRect(room);
      var cur = opts.currentRoomId === room.id;
      var lines = splitLabel(room.name || 'Room');
      var maxLen = Math.max.apply(null, lines.map(function (l) { return l.length; }));
      var fs = Math.max(9, Math.min(24, Math.min(R.w / (maxLen * 0.62), (R.d - 6) / (lines.length * 1.3))));
      var lineH = fs * 1.12, cy = R.y + R.d / 2;
      var spans = lines.map(function (l, i) {
        return '<tspan x="' + r2(R.x + R.w / 2) + '" y="' + r2(cy + (i - (lines.length - 1) / 2) * lineH) + '">' + esc(l) + '</tspan>';
      }).join('');
      out.push('<g class="pl-room' + (cur ? ' is-current' : '') + '" data-room="' + esc(room.id) + '">' +
        '<rect x="' + r2(R.x) + '" y="' + r2(R.y) + '" width="' + r2(R.w) + '" height="' + r2(R.d) + '" rx="5" fill="' + roomColor(data, room) + '"></rect>' +
        '<text font-size="' + r2(fs) + '">' + spans + '</text></g>');
    });
    ((data && data.doors) || []).forEach(function (door) {
      var g = doorGap(data, door);
      if (!g) return;
      if (g.orient === 'v') {
        out.push('<line class="pl-door-cut" x1="' + r2(g.coord) + '" y1="' + r2(g.lo) + '" x2="' + r2(g.coord) + '" y2="' + r2(g.hi) + '"></line>');
        out.push('<line class="pl-door" x1="' + r2(g.coord) + '" y1="' + r2(g.lo) + '" x2="' + r2(g.coord) + '" y2="' + r2(g.hi) + '"></line>');
      } else {
        out.push('<line class="pl-door-cut" x1="' + r2(g.lo) + '" y1="' + r2(g.coord) + '" x2="' + r2(g.hi) + '" y2="' + r2(g.coord) + '"></line>');
        out.push('<line class="pl-door" x1="' + r2(g.lo) + '" y1="' + r2(g.coord) + '" x2="' + r2(g.hi) + '" y2="' + r2(g.coord) + '"></line>');
      }
    });
    if (opts.marker) out.push(markerSvg(opts.marker));
    out.push('</svg>');
    el.innerHTML = out.join('');
    return el.querySelector('svg');
  }

  var api = {
    COLORS: COLORS, OUTDOOR: OUTDOOR, BG: BG,
    num: num, r2: r2, esc: esc,
    roomRect: roomRect, roomById: roomById, roomColor: roomColor,
    sharedEdge: sharedEdge, doorGap: doorGap, bounds: bounds,
    markerSvg: markerSvg, renderPlan: renderPlan
  };
  root.MarquePlan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
