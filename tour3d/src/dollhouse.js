/* MARQUE dollhouse — the 3D cutaway view for the walkthrough player.
   Built with the bundled Three.js r147. No new dependency, no paid asset, nothing downloaded:
   every material and texture is drawn in code from the MARQUE palette
   (charcoal #171C19, deep olive #29382F, ivory #F1EBDD, champagne #B39A70).
   The demo listing may set "dollhouse": true in its data to show an illustrative
   staged cutaway (furniture and lamps for the fictional sample only). Real tours
   keep the plain model: rooms, walls and doors only. */
(function (root) {
  'use strict';

  function makeRng(seed) {
    var a = seed || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function ctex(T, w, h, draw) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    draw(g, w, h);
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function rep(tex, x, y) {
    var t = tex.clone();
    t.repeat.set(x, y);
    t.needsUpdate = true;
    return t;
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /* ---------- texture painters (all procedural, all small) ---------- */
  function drawWood(base, dark, light, seed) {
    return function (g, w, h) {
      var r = makeRng(seed || 7);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      var rows = 6, ph = h / rows;
      for (var i = 0; i < rows; i++) {
        g.fillStyle = i % 2 ? 'rgba(35,22,10,.07)' : 'rgba(255,236,205,.05)';
        g.fillRect(0, i * ph, w, ph);
        for (var k = 0; k < 12; k++) {
          g.strokeStyle = r() < .5 ? dark : light;
          g.globalAlpha = .07 + r() * .10;
          g.lineWidth = .6 + r() * 1.1;
          var y = i * ph + r() * ph;
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(w * .33, y + (r() - .5) * 5, w * .66, y + (r() - .5) * 5, w, y + (r() - .5) * 3);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(24,16,9,.45)';
        g.fillRect(0, i * ph, w, 1.3);
        g.fillRect(Math.floor((i * 97 + 41) % (w - 10)), i * ph, 1.2, ph);
      }
    };
  }
  function drawStone(base, vein, seed) {
    return function (g, w, h) {
      var r = makeRng(seed || 3);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 24; i++) {
        g.strokeStyle = vein; g.globalAlpha = .05 + r() * .12; g.lineWidth = .6 + r() * 1.6;
        g.beginPath();
        var x = r() * w, y = r() * h;
        g.moveTo(x, y);
        g.bezierCurveTo(x + 40 + r() * 60, y + (r() - .5) * 30, x + 90 + r() * 50, y + (r() - .5) * 40, x + 150 + r() * 60, y + (r() - .5) * 30);
        g.stroke();
      }
      g.globalAlpha = .05;
      for (var k = 0; k < 800; k++) { g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
      g.globalAlpha = 1;
    };
  }
  function drawTiles(base, joint, n, seed) {
    return function (g, w, h) {
      var r = makeRng(seed || 5);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (var k = 0; k < 260; k++) { g.globalAlpha = .04; g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
      g.globalAlpha = .7;
      var s = w / n;
      g.strokeStyle = joint; g.lineWidth = 1.6;
      for (var i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
        g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
      }
      g.globalAlpha = 1;
    };
  }
  function drawMottle(base, seed) {
    return function (g, w, h) {
      var r = makeRng(seed || 11);
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (var k = 0; k < 1400; k++) {
        g.globalAlpha = .04 + r() * .08;
        g.fillStyle = r() < .5 ? '#000' : '#fff';
        var s = 1 + r() * 2.2;
        g.fillRect(r() * w, r() * h, s, s);
      }
      g.globalAlpha = 1;
    };
  }
  function drawRug(g, w, h) {
    g.fillStyle = '#d8cfbb'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#cdc2aa'; g.fillRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#3c4b41'; g.lineWidth = 7; g.strokeRect(16, 16, w - 32, h - 32);
    g.strokeStyle = '#b39a70'; g.lineWidth = 2; g.strokeRect(28, 28, w - 56, h - 56);
    g.strokeStyle = '#79806f'; g.lineWidth = 2; g.globalAlpha = .35;
    for (var i = 0; i < 9; i++) {
      var x = 48 + i * (w - 96) / 8;
      g.beginPath(); g.moveTo(x, 60); g.lineTo(x, h - 60); g.stroke();
    }
    g.globalAlpha = 1;
    var r = makeRng(17);
    for (var k = 0; k < 1200; k++) { g.globalAlpha = .04; g.fillStyle = r() < .5 ? '#000' : '#fff'; g.fillRect(r() * w, r() * h, 2, 2); }
    g.globalAlpha = 1;
  }
  function drawWater(g, w, h) {
    g.fillStyle = '#2e7d78'; g.fillRect(0, 0, w, h);
    var r = makeRng(29);
    for (var i = 0; i < 26; i++) {
      g.strokeStyle = i % 2 ? 'rgba(210,245,236,.35)' : 'rgba(16,60,58,.35)';
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      var y = r() * h, x = r() * w;
      g.moveTo(x, y);
      g.bezierCurveTo(x + 20, y - 6, x + 40, y + 6, x + 70 + r() * 30, y);
      g.stroke();
    }
  }
  function drawArt(seed, bg, a, b, c) {
    return function (g, w, h) {
      var r = makeRng(seed);
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = a;
      g.beginPath(); g.arc(w * .62, h * .4, w * .3, 0, Math.PI * 2); g.fill();
      g.fillStyle = b;
      g.beginPath(); g.moveTo(w * .12, h * .82); g.quadraticCurveTo(w * .34, h * .3, w * .62, h * .62); g.quadraticCurveTo(w * .8, h * .8, w * .12, h * .82); g.fill();
      g.strokeStyle = c; g.lineWidth = 3;
      for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * .1, h * (.2 + i * .12)); g.lineTo(w * (.5 + r() * .4), h * (.16 + i * .12)); g.stroke(); }
    };
  }
  function drawEnv(g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1c2621');
    gr.addColorStop(.36, '#3a463d');
    gr.addColorStop(.5, '#a58a60');
    gr.addColorStop(.6, '#3a352b');
    gr.addColorStop(1, '#0b0f0d');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var rg = g.createRadialGradient(w * .3, h * .34, 0, w * .3, h * .34, w * .2);
    rg.addColorStop(0, 'rgba(255,236,200,.95)');
    rg.addColorStop(.4, 'rgba(255,210,150,.35)');
    rg.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  }

  root.MarqueDollhouse = function (opt) {
    var T = opt.THREE;
    var PLAN = opt.plan;
    var DATA = opt.data;
    var L = DATA.listing || {};
    var rooms = (DATA.rooms || []).slice();
    var vps = (DATA.viewpoints || []).filter(function (v) { return v && v.photo; });
    var planCfg = DATA.plan || {};
    var WALL_H = Math.max(20, Number(planCfg.wallHeight) || 64);
    var num = PLAN.num;
    var reduced = !!opt.reducedMotion;
    var roomsById = {};
    rooms.forEach(function (r) { roomsById[r.id] = r; });
    var vpsById = {};
    vps.forEach(function (v, i) { v._i = i; vpsById[v.id] = v; });

    var renderer, scene, camera, group, orbit, raycaster, pickables = [], focusMesh = null, labels = [];
    var size = { w: 0, h: 0 }, active = false, loopRaf = 0, tween = null;
    var pointers = new Map(), drag = null, pinch = null;
    var VIEWS = {
      corner: { theta: -0.62, phi: 0.87, zoom: 1.0 },
      top: { theta: 0, phi: 0.44, zoom: 1.12 },
      front: { theta: 0, phi: 1.02, zoom: 1.05 }
    };

    /* ---------- shared mesh helpers ---------- */
    var geoCache = {};
    function std(o) { o.envMapIntensity = o.envMapIntensity == null ? 0.12 : o.envMapIntensity; return new T.MeshStandardMaterial(o); }
    function softGeo(w, h, d, r, bev) {
      var key = [w, h, d, r, bev].join('|');
      if (geoCache[key]) return geoCache[key];
      var rr = Math.max(0.1, Math.min(r, w / 2 - 0.05, h / 2 - 0.05, d / 2 - 0.05));
      var bb = Math.max(0.05, Math.min(bev, w / 2 - rr, h / 2 - rr, d / 2 - rr));
      var iw = Math.max(0.1, w - bb * 2), ih = Math.max(0.1, h - bb * 2), id = Math.max(0.1, d - bb * 2);
      var rad = Math.min(rr, iw / 2, ih / 2);
      var s = new T.Shape();
      var x0 = -iw / 2, y0 = -ih / 2, x1 = iw / 2, y1 = ih / 2;
      s.moveTo(x0 + rad, y0);
      s.lineTo(x1 - rad, y0); s.quadraticCurveTo(x1, y0, x1, y0 + rad);
      s.lineTo(x1, y1 - rad); s.quadraticCurveTo(x1, y1, x1 - rad, y1);
      s.lineTo(x0 + rad, y1); s.quadraticCurveTo(x0, y1, x0, y1 - rad);
      s.lineTo(x0, y0 + rad); s.quadraticCurveTo(x0, y0, x0 + rad, y0);
      var g = new T.ExtrudeGeometry(s, { depth: id, bevelEnabled: true, bevelThickness: bb, bevelSize: bb, bevelSegments: 2, curveSegments: 3 });
      g.translate(0, 0, -id / 2);
      geoCache[key] = g;
      return g;
    }
    function sbox(parent, w, h, d, mat, x, y0, z, ry, r, bev) {
      if (!(r > 0)) r = Math.min(2.4, Math.min(w, h, d) * 0.22);
      if (bev == null) bev = Math.min(0.55, Math.min(w, h, d) * 0.12);
      var m = new T.Mesh(softGeo(w, h, d, r, bev), mat);
      m.position.set(x, y0 + h / 2, z);
      if (ry) m.rotation.y = ry;
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function pbox(parent, w, h, d, mat, x, y0, z, ry) {
      var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
      m.position.set(x, y0 + h / 2, z);
      if (ry) m.rotation.y = ry;
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function cyl(parent, rt, rb, h, mat, x, y0, z, seg) {
      var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), mat);
      m.position.set(x, y0 + h / 2, z);
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function sph(parent, r, mat, x, y, z, sx, sy, sz, seg) {
      var m = new T.Mesh(new T.SphereGeometry(r, seg || 12, Math.max(8, (seg || 12) - 2)), mat);
      m.position.set(x, y, z);
      if (sx || sy || sz) m.scale.set(sx || 1, sy || 1, sz || 1);
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function rod(parent, mat, x1, y1, z1, x2, y2, z2, r, seg) {
      var a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2);
      var d = new T.Vector3().subVectors(b, a);
      var len = d.length();
      if (len < 0.01) return null;
      var m = new T.Mesh(new T.CylinderGeometry(r, r, len, seg || 8), mat);
      m.position.copy(a).add(b).multiplyScalar(.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function at(parent, x, z, ry) {
      var g = new T.Group();
      g.position.set(x, 0, z);
      if (ry) g.rotation.y = ry;
      parent.add(g);
      return g;
    }
    function noShadow(m) { if (m) { m.castShadow = false; m.receiveShadow = false; } return m; }

    function makeLabel(text) {
      text = String(text || 'Room');
      var c = document.createElement('canvas');
      var g = c.getContext('2d');
      var fs = 25, padX = 26, h = 52;
      var font = '600 ' + fs + 'px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
      g.font = font;
      var tw = Math.ceil(g.measureText(text).width);
      c.width = Math.max(92, tw + padX * 2);
      c.height = h;
      g = c.getContext('2d');
      g.font = font;
      var r = h / 2;
      g.beginPath();
      g.moveTo(r, 2); g.lineTo(c.width - r, 2); g.arc(c.width - r, r, r - 2, -Math.PI / 2, Math.PI / 2);
      g.lineTo(r, h - 2); g.arc(r, r, r - 2, Math.PI / 2, Math.PI * 1.5); g.closePath();
      g.fillStyle = 'rgba(241,235,221,.94)'; g.fill();
      g.lineWidth = 2.5; g.strokeStyle = 'rgba(179,154,112,.85)'; g.stroke();
      g.fillStyle = '#1B231F'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, c.width / 2, h / 2 + 1.5);
      var tex = new T.CanvasTexture(c);
      tex.encoding = T.sRGBEncoding;
      tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
      var spr = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
      var hgt = 19;
      spr.scale.set(hgt * c.width / c.height, hgt, 1);
      spr.renderOrder = 10;
      return spr;
    }

    function buildScene(rnd) {
      renderer = rnd;
      var lowPower = !!opt.mobile;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.setClearColor(0x000000, 0);

      scene = new T.Scene();
      camera = new T.PerspectiveCamera(38, 1, 1, 9000);
      raycaster = new T.Raycaster();

      var envSrc = ctex(T, 512, 256, drawEnv);
      envSrc.mapping = T.EquirectangularReflectionMapping;
      envSrc.wrapS = envSrc.wrapT = T.ClampToEdgeWrapping;
      var pm = new T.PMREMGenerator(renderer);
      pm.compileEquirectangularShader();
      scene.environment = pm.fromEquirectangular(envSrc).texture;
      envSrc.dispose(); pm.dispose();

      var b = PLAN.bounds(DATA);
      var cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
      var maxDim = Math.max(b.x1 - b.x0, b.y1 - b.y0, 200);
      group = new T.Group();
      group.position.set(-cx, 0, -cz);
      scene.add(group);

      /* ---------- textures and materials ---------- */
      var TX = {
        oak: ctex(T, 256, 256, drawWood('#8e6a43', '#4c341a', '#c59e6c', 21)),
        walnut: ctex(T, 128, 128, drawWood('#5b4129', '#2c1c10', '#8a6a45', 33)),
        deck: ctex(T, 256, 256, drawWood('#8b7660', '#4a3a2a', '#c0a888', 51)),
        stone: ctex(T, 256, 256, drawStone('#e9e2d4', '#b6a992', 4)),
        counter: ctex(T, 256, 256, drawStone('#efe9dd', '#9f9483', 9)),
        plaster: ctex(T, 128, 128, drawMottle('#e7dec9', 2)),
        fabric: ctex(T, 64, 64, drawMottle('#ded5c1', 4)),
        lawn: ctex(T, 128, 128, drawMottle('#2a3727', 6)),
        bathTile: ctex(T, 256, 256, drawTiles('#d5cec1', '#8a8172', 2, 8)),
        pavers: ctex(T, 256, 256, drawTiles('#7f6f5a', '#392f25', 3, 12)),
        water: ctex(T, 128, 128, drawWater),
        rug: ctex(T, 256, 256, drawRug),
        artA: ctex(T, 96, 128, drawArt(41, '#e4dac6', '#b39a70', '#3c4b41', '#8a6a45')),
        artB: ctex(T, 96, 128, drawArt(55, '#2f3d35', '#d8c9ab', '#9a6a3f', '#b39a70'))
      };
      TX.rug.wrapS = TX.rug.wrapT = T.ClampToEdgeWrapping;

      var M = {
        wall: std({ map: TX.plaster, color: 0xf3e7d1, roughness: .95 }),
        wallCap: std({ color: 0x1b251f, roughness: .82, metalness: .05 }),
        plinth: std({ color: 0x141a17, roughness: .85 }),
        walnut: std({ color: 0x5a4028, roughness: .56, metalness: .04 }),
        walnutDark: std({ color: 0x37291d, roughness: .62 }),
        oak: std({ color: 0x9d7a52, roughness: .68 }),
        counter: std({ map: TX.counter, roughness: .28, metalness: .04, envMapIntensity: .7 }),
        ceramic: std({ color: 0xf2ece0, roughness: .22, metalness: .02, envMapIntensity: .7 }),
        ceramic2: std({ color: 0xf2ece0, roughness: .22, metalness: .02, envMapIntensity: .7, side: T.DoubleSide }),
        brass: std({ color: 0xB39A70, roughness: .32, metalness: .88, envMapIntensity: 1.0 }),
        blackMetal: std({ color: 0x1b211e, roughness: .42, metalness: .55 }),
        fabricIvory: std({ map: TX.fabric, color: 0xf0e7d6, roughness: 1 }),
        fabricOlive: std({ color: 0x3f5046, roughness: 1 }),
        fabricOchre: std({ color: 0x9a6a3f, roughness: 1 }),
        rug: std({ map: TX.rug, roughness: .96 }),
        rugPlain: std({ color: 0xcbc0aa, roughness: .95 }),
        leaf: std({ color: 0x33503c, roughness: .85 }),
        leafDark: std({ color: 0x243a2e, roughness: .9 }),
        soil: std({ color: 0x2a231c, roughness: 1 }),
        pot: std({ color: 0x2c3430, roughness: .55 }),
        potLight: std({ color: 0xcdbfa6, roughness: .6 }),
        towel: std({ color: 0xefe8da, roughness: 1 }),
        screen: std({ color: 0x0e1413, roughness: .12, metalness: .5, envMapIntensity: 1.1 }),
        mirror: std({ color: 0xc3cfc9, roughness: .06, metalness: 1, envMapIntensity: 1.6 }),
        glass: new T.MeshStandardMaterial({ color: 0xa9c9c3, transparent: true, opacity: .26, roughness: .05, metalness: .1, depthWrite: false, envMapIntensity: 1.4 }),
        glassRail: new T.MeshStandardMaterial({ color: 0xb6cfca, transparent: true, opacity: .2, roughness: .04, metalness: .1, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.4 }),
        lampWarm: std({ color: 0xfff1d9, emissive: 0xffb668, emissiveIntensity: 2.0, roughness: .5 }),
        lampShade: std({ color: 0xf1e6cf, emissive: 0xffb668, emissiveIntensity: .75, roughness: .9, side: T.DoubleSide }),
        strip: new T.MeshBasicMaterial({ color: 0xffd9a6 }),
        water: std({ map: TX.water, roughness: .08, metalness: .15, transparent: true, opacity: .94, emissive: 0x1c615c, emissiveIntensity: .42, envMapIntensity: .9 }),
        deck: std({ map: TX.deck, roughness: .8 }),
        lawn: std({ map: TX.lawn, roughness: 1 }),
        pavers: std({ map: TX.pavers, roughness: .9 }),
        bathTile: std({ map: TX.bathTile, roughness: .42, metalness: .03, envMapIntensity: .7 }),
        artA: std({ map: TX.artA, roughness: .82 }),
        artB: std({ map: TX.artB, roughness: .82 })
      };
      var glowMap = ctex(T, 128, 128, function (g, w, h) {
        var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,232,192,1)'); gr.addColorStop(.32, 'rgba(255,194,126,.5)'); gr.addColorStop(1, 'rgba(255,170,90,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      });
      glowMap.wrapS = glowMap.wrapT = T.ClampToEdgeWrapping;
      function glow(parent, x, y, z, s, op, col) {
        var sm = new T.SpriteMaterial({ map: glowMap, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: op == null ? .8 : op });
        if (col) sm.color.setHex(col);
        var sp = new T.Sprite(sm);
        sp.position.set(x, y, z); sp.scale.set(s, s, 1);
        parent.add(sp);
        return sp;
      }
      var RG = new T.Group();
      RG.position.y = 3;
      group.add(RG);
      var dressed = !!L.dollhouse;

      /* ---------- light ---------- */
      scene.add(new T.HemisphereLight(0xffedd4, 0x161c17, 0.12));
      var key = new T.DirectionalLight(0xffd9a6, 0.95);
      key.position.set(maxDim * 0.56, maxDim * 1.3, -maxDim * 0.3);
      key.target.position.set(0, 8, 0);
      key.castShadow = true;
      var shm = lowPower ? 1024 : 2048;
      key.shadow.mapSize.set(shm, shm);
      var sc = key.shadow.camera;
      sc.left = -maxDim * 0.84; sc.right = maxDim * 0.84;
      sc.top = maxDim * 0.84; sc.bottom = -maxDim * 0.84;
      sc.near = 20; sc.far = maxDim * 4.2;
      sc.updateProjectionMatrix();
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.45;
      scene.add(key); scene.add(key.target);
      var fill = new T.DirectionalLight(0xbfcfc4, 0.18);
      fill.position.set(-maxDim * 0.65, maxDim * 0.75, maxDim * 0.95);
      scene.add(fill);

      /* ---------- soft shadow under the model ---------- */
      var blobTex = ctex(T, 128, 128, function (g, w, h) {
        var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, 'rgba(4,8,6,.8)'); gr.addColorStop(.55, 'rgba(4,8,6,.35)'); gr.addColorStop(1, 'rgba(4,8,6,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      });
      blobTex.wrapS = blobTex.wrapT = T.ClampToEdgeWrapping;
      var ao = new T.Mesh(new T.PlaneGeometry(maxDim * 1.7, maxDim * 1.35), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .8 }));
      ao.rotation.x = -Math.PI / 2;
      ao.position.y = -3.4;
      scene.add(ao);
      var ground = new T.Mesh(new T.PlaneGeometry(maxDim * 6, maxDim * 6), new T.ShadowMaterial({ opacity: .62 }));
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -3.6;
      ground.receiveShadow = true;
      scene.add(ground);

      /* ---------- floors, labels, walls ---------- */
      var gaps = [];
      var livR = roomsById.living ? PLAN.roomRect(roomsById.living) : null;
      if (dressed && livR) gaps.push({ orient: 'h', coord: livR.y + livR.d, lo: livR.x + livR.w * 0.47, hi: livR.x + livR.w * 0.86, glass: true });
      (DATA.doors || []).forEach(function (d) { var gp = PLAN.doorGap(DATA, d); if (gp) gaps.push(gp); });
      var wallMats = [M.wall, M.wall, M.wallCap, M.wall, M.wall, M.wall];
      function floorMat(room, R) {
        if (room.outdoor) return std({ map: rep(TX.lawn, R.w / 70, R.d / 70), roughness: 1 });
        if (dressed && room.id === 'bath') return std({ map: rep(TX.bathTile, R.w / 64, R.d / 64), color: 0xece2d2, roughness: .42, metalness: .03, envMapIntensity: .5 });
        return std({ map: rep(TX.oak, R.w / 95, R.d / 95), color: 0xe8d0ae, roughness: .58, metalness: .02, envMapIntensity: .3 });
      }
      rooms.forEach(function (room) {
        var R = PLAN.roomRect(room);
        pbox(group, R.w, 3, R.d, M.plinth, R.x + R.w / 2, -3, R.y + R.d / 2).castShadow = false;
        var floor = new T.Mesh(new T.BoxGeometry(Math.max(1, R.w - 0.5), 3, Math.max(1, R.d - 0.5)), floorMat(room, R));
        floor.position.set(R.x + R.w / 2, 1.5, R.y + R.d / 2);
        floor.receiveShadow = true;
        floor.userData.roomId = room.id;
        group.add(floor);
        pickables.push(floor);
        if (!opt.mobile) {
          var lab = makeLabel(room.name || 'Room');
          if (dressed && room.id === 'garden') lab.position.set(R.x + 190, 25, R.y + 108);
          else lab.position.set(R.x + R.w / 2, room.outdoor ? 34 : WALL_H + 16, R.y + R.d / 2);
          lab.userData.roomId = room.id;
          group.add(lab);
          pickables.push(lab);
          labels.push(lab);
        }
      });
      var segs = {};
      function addSeg(orient, coord, s0, s1, roomId, h) {
        if (s1 - s0 < 0.6) return;
        var k = orient + '|' + Math.round(coord * 10) + '|' + Math.round(s0 * 10) + '|' + Math.round(s1 * 10);
        if (!segs[k]) segs[k] = { orient: orient, coord: coord, s0: s0, s1: s1, roomId: roomId, h: h };
        else if (h > segs[k].h) segs[k].h = h;
      }
      function cut(start, end, list) {
        var parts = [[start, end]];
        list.forEach(function (gp) {
          var out = [];
          parts.forEach(function (p) {
            if (gp.hi <= p[0] || gp.lo >= p[1]) { out.push(p); return; }
            if (gp.lo > p[0] + 0.5) out.push([p[0], gp.lo]);
            if (gp.hi < p[1] - 0.5) out.push([gp.hi, p[1]]);
          });
          parts = out;
        });
        return parts;
      }
      rooms.forEach(function (room) {
        if (dressed && room.outdoor) return; /* the staged garden has glass railings instead */
        var R = PLAN.roomRect(room);
        var x0 = R.x, x1 = R.x + R.w, y0 = R.y, y1 = R.y + R.d;
        var h = room.outdoor ? Math.min(WALL_H, 12) : WALL_H;
        [[y0, x0, x1], [y1, x0, x1]].forEach(function (e) {
          var list = gaps.filter(function (gp) { return gp.orient === 'h' && Math.abs(gp.coord - e[0]) < 0.6; });
          cut(e[1], e[2], list).forEach(function (p) { addSeg('h', e[0], p[0], p[1], room.id, h); });
        });
        [[x0, y0, y1], [x1, y0, y1]].forEach(function (e) {
          var list = gaps.filter(function (gp) { return gp.orient === 'v' && Math.abs(gp.coord - e[0]) < 0.6; });
          cut(e[1], e[2], list).forEach(function (p) { addSeg('v', e[0], p[0], p[1], room.id, h); });
        });
      });
      Object.keys(segs).forEach(function (k) {
        var s = segs[k];
        var len = s.s1 - s.s0, mid = (s.s0 + s.s1) / 2, th = 5, h = s.h || WALL_H;
        var geo = s.orient === 'h' ? new T.BoxGeometry(len, h, th) : new T.BoxGeometry(th, h, len);
        var mesh = new T.Mesh(geo, wallMats);
        if (s.orient === 'h') mesh.position.set(mid, h / 2, s.coord);
        else mesh.position.set(s.coord, h / 2, mid);
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData.roomId = s.roomId;
        group.add(mesh);
        pickables.push(mesh);
      });
      gaps.forEach(function (gp) {
        if (gp.glass) return;
        var len = gp.hi - gp.lo, mid = (gp.lo + gp.hi) / 2;
        var geo = gp.orient === 'h' ? new T.BoxGeometry(len, 0.8, 3.4) : new T.BoxGeometry(3.4, 0.8, len);
        var tm = new T.Mesh(geo, M.brass);
        if (gp.orient === 'h') tm.position.set(mid, 3.4, gp.coord);
        else tm.position.set(gp.coord, 3.4, mid);
        group.add(tm);
      });

      /* viewpoint markers: flat champagne dot on the floor, big invisible hit area */
      var hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      vps.forEach(function (vp) {
        if (!roomsById[vp.room]) return;
        var px = num(vp.x, 0), pz = num(vp.y, 0);
        var dot = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 0.9, 18), M.brass);
        dot.position.set(px, 3.6, pz);
        dot.castShadow = false;
        group.add(dot);
        var hit = new T.Mesh(new T.SphereGeometry(16, 10, 8), hitMat);
        hit.position.set(px, 8, pz);
        hit.userData.vpId = vp.id;
        group.add(hit);
        pickables.push(hit);
      });

      focusMesh = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshBasicMaterial({ color: 0xB39A70, transparent: true, opacity: .14, depthWrite: false }));
      focusMesh.rotation.x = -Math.PI / 2;
              focusMesh.position.y = 3.45;
      focusMesh.visible = false;
      focusMesh.renderOrder = 2;
      group.add(focusMesh);

      if (dressed) dress();

      orbit = {
        theta: VIEWS.corner.theta, phi: VIEWS.corner.phi, radius: maxDim * 1.3,
        baseRadius: maxDim * 1.3, min: maxDim * 0.34, max: maxDim * 2.2,
        target: new T.Vector3(0, 16, 0),
        cx: cx, cz: cz, auto: !reduced
      };
      bindEvents();
      resize();
      draw();

      /* ---------- furniture builders (staged demo only) ---------- */
      function globeLamp(parent, x, y, z, r, gs) {
        r = r || 2.4;
        sph(parent, r * 1.14, M.brass, x, y - r * 0.2, z, 1, .5, 1, 12);
        sph(parent, r, M.lampWarm, x, y, z, 1, 1, 1, 16).castShadow = false;
        glow(parent, x, y, z, (gs || r * 11) * .72, .42);
      }
      function floorLamp(parent, x, z, h) {
        h = h || 42;
        cyl(parent, 2.6, 3.2, .8, M.brass, x, 0, z, 18);
        cyl(parent, .45, .45, h, M.brass, x, .8, z, 8);
        var sh = new T.Mesh(new T.CylinderGeometry(4.2, 6.2, 8, 18, 1, true), M.lampShade);
        sh.position.set(x, h + 4.8, z);
        parent.add(sh);
        glow(parent, x, h + 6, z, 22, .34);
      }
      function plant(parent, x, z, s, kind) {
        s = s || 1;
        var potH = 12 * s, potR = 6.5 * s;
        cyl(parent, potR, potR * .78, potH, M.pot, x, 0, z, 18);
        cyl(parent, potR * .84, potR * .84, .8, M.soil, x, potH - .5, z, 16);
        if (kind === 'bush') {
          for (var i = 0; i < 7; i++) {
            var a = i * 0.9, rr = (i ? 4.5 : 0) * s;
            sph(parent, (i ? 4.4 + (i % 2) * .8 : 5.6) * s, i % 2 ? M.leaf : M.leafDark, x + Math.cos(a) * rr, potH + (4.5 + (i % 3) * 2.2) * s, z + Math.sin(a) * rr, 1, .85, 1, 10);
          }
          return;
        }
        cyl(parent, .7 * s, .9 * s, 26 * s, M.walnutDark, x, potH - .5, z, 8);
        for (var j = 0; j < 9; j++) {
          var ang = j * 2.4, yy = potH + (10 + j * 2.4) * s, off = (3.2 - j * .12) * s;
          var leaf = new T.Mesh(new T.SphereGeometry(5.4 * s, 10, 8), j % 2 ? M.leaf : M.leafDark);
          leaf.scale.set(1, .16, .62);
          leaf.position.set(x + Math.cos(ang) * off, yy, z + Math.sin(ang) * off);
          leaf.rotation.y = -ang; leaf.rotation.z = .35;
          leaf.castShadow = true; leaf.receiveShadow = true;
          parent.add(leaf);
        }
      }
      function tree(parent, x, z, s) {
        s = s || 1;
        var pw = 34 * s;
        pbox(parent, pw, 9, pw, M.wallCap, x, 0, z);
        pbox(parent, pw - 4, 1.4, pw - 4, M.soil, x, 8.6, z).castShadow = false;
        cyl(parent, 2.1 * s, 3.2 * s, 40 * s, M.walnutDark, x, 9, z, 10);
        var r = makeRng(Math.round(x * 3 + z));
        for (var i = 0; i < 11; i++) {
          var a = r() * 6.283, d = r() * 14 * s;
          sph(parent, (9.5 + r() * 6.5) * s, i % 3 ? M.leaf : M.leafDark, x + Math.cos(a) * d, 48 * s + (r() * 20 - 4) * s, z + Math.sin(a) * d, 1, .8, 1, 10);
        }
      }
      function shrubs(parent, x0, x1, z, n, s) {
        var r = makeRng(Math.round(x0 * 3 + z * 7));
        for (var i = 0; i < n; i++) {
          var px = x0 + (x1 - x0) * (i + .5) / n + (r() - .5) * 4;
          var rr = (4 + r() * 2.6) * (s || 1);
          sph(parent, rr, i % 2 ? M.leaf : M.leafDark, px, 6.6 + rr * .5, z + (r() - .5) * 4, 1, .82, 1, 10);
        }
      }
      function makeSofa(parent, x, z, ry, len, mat) {
        var g = at(parent, x, z, ry);
        var D = 30;
        sbox(g, len, 6, D, mat, 0, 2, 0, 0, 2, .8);
        var n = 3, cw = (len - 12) / n;
        for (var i = 0; i < n; i++) sbox(g, cw - 1.6, 5.6, D - 13, mat, -len / 2 + 6 + cw * (i + .5), 8, -5, 0, 1.8, .8);
        for (i = 0; i < n; i++) sbox(g, cw - 1.6, 15, 8, mat, -len / 2 + 6 + cw * (i + .5), 10, D / 2 - 6, 0, 2.4, 1.2);
        sbox(g, 7, 15, D, mat, -len / 2 + 3.2, 6, 0, 0, 2.2, .9);
        sbox(g, 7, 15, D, mat, len / 2 - 3.2, 6, 0, 0, 2.2, .9);
        sbox(g, 12, 12, 5, M.fabricOchre, -len / 2 + 24, 13.4, D / 2 - 13, .18, 2.2, 1.1);
        sbox(g, 12, 12, 5, M.fabricOlive, len / 2 - 26, 13.4, D / 2 - 13, -.14, 2.2, 1.1);
        [-len / 2 + 8, len / 2 - 8].forEach(function (lx) {
          [D / 2 - 5, -D / 2 + 5].forEach(function (lz) { cyl(g, .7, .5, 2.4, M.brass, lx, 0, lz, 8); });
        });
        return g;
      }
      function makeArmchair(parent, x, z, ry, mat) {
        var g = at(parent, x, z, ry);
        var W = 36, D = 34;
        sbox(g, W, 6, D, mat, 0, 2, 0, 0, 2, .8);
        sbox(g, W - 12, 5.4, D - 12, mat, 0, 8, -5, 0, 1.8, .8);
        sbox(g, W - 12, 15, 8, mat, 0, 10, D / 2 - 6, 0, 2.4, 1.2);
        sbox(g, 7, 14, D, mat, -W / 2 + 3.2, 6, 0, 0, 2.2, .9);
        sbox(g, 7, 14, D, mat, W / 2 - 3.2, 6, 0, 0, 2.2, .9);
        sbox(g, 11, 11, 4.6, M.fabricOlive, 0, 13.2, D / 2 - 13, .1, 2, 1);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
          cyl(g, .7, .5, 2.4, M.brass, p[0] * (W / 2 - 6), 0, p[1] * (D / 2 - 5), 8);
        });
        return g;
      }
      function makeChair(parent, x, z, ry) {
        var g = at(parent, x, z, ry);
        var W = 17, D = 17;
        sbox(g, W, 3.6, D, M.fabricIvory, 0, 10.4, 0, 0, 1.4, .6);
        sbox(g, W, 15, 3.4, M.fabricIvory, 0, 13.5, D / 2 - 2, 0, 1.4, .8);
        pbox(g, W - 2, 3.4, 1.4, M.walnut, 0, 27.2, D / 2 - 1.6);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
          rod(g, M.walnutDark, p[0] * (W / 2 - 2.2), 0, p[1] * (D / 2 - 2.2), p[0] * (W / 2 - 2.6), 10.4, p[1] * (D / 2 - 2.6), .7);
        });
        return g;
      }
      function makeLounger(parent, x, z, ry) {
        var g = at(parent, x, z, ry);
        var W = 24, Lx = 56;
        sbox(g, W, 3, Lx, M.walnut, 0, 3, 0, 0, 1, .5);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { cyl(g, .8, .7, 3, M.walnutDark, p[0] * (W / 2 - 3), 0, p[1] * (Lx / 2 - 4), 8); });
        sbox(g, W - 3, 3.2, Lx - 14, M.fabricIvory, 0, 6, -4, 0, 1.4, 1);
        var back = sbox(g, W - 3, 3.2, 26, M.fabricIvory, 0, 6, 0, 0, 1.4, 1);
        back.position.set(0, 12, Lx / 2 - 12);
        back.rotation.x = -.62;
        rod(g, M.towel, -W / 2 + 5, 11.5, -Lx / 2 + 10, W / 2 - 5, 11.5, -Lx / 2 + 10, 2.6, 12);
        return g;
      }
      function artFrame(parent, x, y0, z, w, h, map, ry) {
        var g = at(parent, x, z, ry || 0);
        pbox(g, w, h, 1.4, M.walnutDark, 0, y0, 0);
        var p = new T.Mesh(new T.PlaneGeometry(w - 4.5, h - 4.5), map);
        p.position.set(0, y0 + h / 2, .8);
        g.add(p);
        return g;
      }
      function bollard(parent, x, z, h) {
        h = h || 15;
        cyl(parent, 2.6, 3, .8, M.brass, x, 0, z, 14);
        cyl(parent, .8, .8, h, M.blackMetal, x, .8, z, 10);
        globeLamp(parent, x, h + 4, z, 2.2, 26);
      }
      function railRun(parent, x1, z1, x2, z2) {
        var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
        if (len < 2) return;
        var g = at(parent, (x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(dx, dz));
        sbox(g, 5, 3.2, len, M.wallCap, 0, 0, 0, 0, .6, .4);
        noShadow(pbox(g, 1, 13.6, len - 2, M.glassRail, 0, 3.2, 0));
        pbox(g, 1.7, 1.2, len + 1, M.brass, 0, 17.4, 0);
        var n = Math.max(1, Math.round(len / 64));
        for (var i = 0; i <= n; i++) pbox(g, 2, 14.2, 2, M.blackMetal, 0, 3.2, -len / 2 + len * i / n);
      }

      /* ---------- the staged demo cutaway (illustration only) ---------- */
      function dress() {
        function warm(hex, inten, dist, x, y, z, decay) {
          var pl = new T.PointLight(hex, inten, dist, decay == null ? 1.6 : decay);
          pl.position.set(x, y + 3, z);
          RG.add(pl);
        }

        /* ===== Living room & kitchen ===== */
        if (roomsById.living) {
          /* rug, sofa facing the media wall, coffee table, armchair */
          pbox(RG, 168, .5, 102, M.rug, 338, .06, 276);
          makeSofa(RG, 338, 303, 0, 128, M.fabricIvory);
          var ct = at(RG, 338, 262, 0);
          pbox(ct, 30, 12.5, 20, M.counter, 0, 0, 0);
          sbox(ct, 68, 3, 27, M.walnut, 0, 12.5, 0, 0, 1.4, .5);
          sbox(ct, 12, 2.4, 8.6, M.fabricOchre, -18, 15.5, 3, .2, .4, .3);
          sbox(ct, 10, 2, 7.4, M.rugPlain, -18, 17.9, 3, -.1, .4, .3);
          cyl(ct, 5.6, 3.6, 3.4, M.potLight, 16, 15.5, -1, 18);
          makeArmchair(RG, 425, 247, 1.72, M.fabricOchre);
          var st = at(RG, 451, 286, 0);
          cyl(st, 5.2, 6, .7, M.brass, 0, 0, 0, 18);
          cyl(st, 1, 1, 11, M.brass, 0, 0, 0, 10);
          cyl(st, 9.5, 9.5, 1.6, M.walnut, 0, 11, 0, 22);
          cyl(st, .5, .5, 5, M.brass, 0, 14, 0, 8);
          globeLamp(st, 0, 21.5, 0, 3, 32);
          floorLamp(RG, 262, 312, 42);
          plant(RG, 456, 316, .95, 'tall');

          /* media wall: timber slats, tv, floating console, paired wall lamps */
          pbox(RG, 104, 46, 2.4, M.walnutDark, 322, 2, 173.8);
          for (var i = 0; i < 25; i++) pbox(RG, 1.9, 45, 1.2, i % 2 ? M.walnut : M.walnutDark, 272 + i * 4.16, 2.5, 175.6);
          pbox(RG, 58, 31, 1.6, M.screen, 322, 13, 176.2);
          pbox(RG, 61, 1.2, 2.2, M.walnutDark, 322, 12.4, 176.3);
          sbox(RG, 86, 11, 15, M.walnut, 322, 0, 183.5, 0, 1, .6);
          cyl(RG, 3.2, 4, 8.4, M.ceramic, 292, 11.6, 183.5, 16);
          sbox(RG, 11, 2.2, 8, M.fabricOlive, 348, 11.8, 183.5, .16, .4, .3);
          sbox(RG, 10, 2, 7, M.rugPlain, 348, 14, 183.5, -.1, .4, .3);
          [282, 362].forEach(function (gx) {
            pbox(RG, 4.6, 15, 1, M.brass, gx, 24, 176.6);
            rod(RG, M.brass, gx, 35, 176.8, gx, 35, 178.8, .4);
            rod(RG, M.brass, gx, 28, 176.8, gx, 28, 178.8, .4);
            globeLamp(RG, gx, 35, 179, 2.3, 26);
            globeLamp(RG, gx, 28, 179, 1.6, 18);
          });

          /* glazed wall to the garden (four sliding panels) */
          [289, 324.25, 359.5, 394.75, 430].forEach(function (fx) {
            pbox(RG, 1.9, 58.4, 3.6, M.blackMetal, fx, .4, 330);
          });
          for (var gp2 = 0; gp2 < 4; gp2++) {
            noShadow(pbox(RG, 33.4, 54, 1, M.glass, 306.6 + gp2 * 35.25, 3, 330));
          }
          pbox(RG, 143, 2.2, 3.6, M.blackMetal, 359.5, 58, 330);
          pbox(RG, 143, .7, 4.2, M.brass, 359.5, .2, 330);

          /* kitchen run along the left wall */
          pbox(RG, 16, 2.8, 116, M.plinth, 133, 0, 242);
          sbox(RG, 18, 12, 120, M.walnut, 133, 2.8, 243, 0, .6, .5);
          for (var dr = 0; dr < 4; dr++) pbox(RG, .6, .9, 17, M.brass, 142.3, 9, 198 + dr * 30);
          sbox(RG, 21, 2.6, 126, M.counter, 133, 14.8, 243, 0, .5, .4);
          pbox(RG, 1.2, 12, 120, M.counter, 123.4, 17.4, 243);
          sbox(RG, 11, 16, 118, M.walnut, 128, 34, 243, 0, .6, .5);
          noShadow(pbox(RG, 1.2, 1, 110, M.strip, 133.6, 33.4, 243));
          pbox(RG, 10, .5, 24, M.screen, 135, 17.4, 266);
          rod(RG, M.brass, 135, 17.6, 280, 135, 25.5, 280, .55);
          rod(RG, M.brass, 135, 25.5, 280, 141, 25.5, 280, .55);
          rod(RG, M.brass, 141, 25.5, 280, 141, 21.5, 280, .55);
          pbox(RG, 10.5, .4, 34, M.screen, 134, 17.45, 214);
          cyl(RG, 5, 5, 4.8, M.brass, 134.5, 17.6, 207, 16);
          sph(RG, 5, M.brass, 134.5, 22.4, 207, 1, .22, 1, 16);
          sbox(RG, 20, 48, 26, M.walnutDark, 133, 0, 317, 0, .8, .5);
          rod(RG, M.brass, 144, 16, 310, 144, 32, 310, .5);

          /* marble waterfall island and three stools */
          var ix = 184, iz = 240;
          pbox(RG, 22, 2.8, 88, M.plinth, ix, 0, iz);
          sbox(RG, 24, 12.4, 92, M.walnut, ix, 2.8, iz, 0, .8, .5);
          sbox(RG, 32, 2.8, 104, M.counter, ix, 15.2, iz, 0, .6, .4);
          pbox(RG, 32, 15.2, 2.6, M.counter, ix, 0, iz - 50.7);
          pbox(RG, 32, 15.2, 2.6, M.counter, ix, 0, iz + 50.7);
          noShadow(pbox(RG, 1, .8, 82, M.strip, ix + 11.4, 13.4, iz));
          [214, 240, 266].forEach(function (sz) {
            var s = at(RG, 208, sz, 0);
            sbox(s, 13.6, 2.4, 13.6, M.walnut, 0, 12.6, 0, 0, 6, .5);
            cyl(s, 6.8, 7, 2.2, M.fabricOchre, 0, 14.2, 0, 20);
            [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (p) {
              rod(s, M.brass, p[0] * 6.4, 0, p[1] * 6.4, p[0] * 4.3, 12.6, p[1] * 4.3, .55);
            });
            var ring = new T.Mesh(new T.TorusGeometry(4.9, .35, 6, 22), M.brass);
            ring.rotation.x = Math.PI / 2; ring.position.y = 5; s.add(ring);
          });
          cyl(RG, 7, 5.2, 2.8, M.walnut, 184, 18, 226, 18);
          sph(RG, 2.1, M.fabricOchre, 181.6, 21.8, 225.4, 1, 1, 1, 10);
          sph(RG, 1.9, M.leaf, 185.6, 21.6, 227.2, 1, 1, 1, 10);
          sbox(RG, 8, 2.4, 20, M.oak, 187.5, 18, 260, .22, .5, .3);
        }

        /* ===== Dining room & stairs ===== */
        if (roomsById.dining) {
          pbox(RG, 140, .5, 88, M.rug, 252, .06, 102);
          var tb = at(RG, 252, 102, 0);
          [-28, 28].forEach(function (lx) { sbox(tb, 3.4, 14, 30, M.walnutDark, lx, 0, 0, 0, .6, .4); });
          sbox(tb, 76, 3.2, 38, M.walnut, 0, 14, 0, 0, 1.4, .6);
          pbox(tb, 30, .3, 16, M.rugPlain, 0, 17.25, 0);
          cyl(tb, 2.2, 2.8, 7, M.ceramic, 0, 17.4, 0, 14);
          rod(tb, M.walnutDark, 0, 24, 0, -4, 36, 2, .35);
          rod(tb, M.walnutDark, 0, 24, 0, 3, 35, -2, .35);
          rod(tb, M.walnutDark, 0, 24, 0, 1, 33, 4, .35);
          [224, 252, 280].forEach(function (cxx) {
            makeChair(RG, cxx, 78, Math.PI);
            makeChair(RG, cxx, 126, 0);
          });
          pbox(RG, 82, 2.6, 13, M.plinth, 240, 0, 40);
          sbox(RG, 86, 13, 15, M.walnut, 240, 2.6, 40, 0, 1, .6);
          sbox(RG, 88, 2, 16, M.counter, 240, 15.6, 40, 0, .5, .4);
          cyl(RG, 3.4, 4.4, 8.6, M.ceramic, 208, 17.6, 40, 16);
          rod(RG, M.walnutDark, 208, 25.6, 40, 205, 39, 41, .35);
          sbox(RG, 9, 1.8, 6.4, M.fabricOchre, 262, 17.6, 40, .2, .4, .3);
          sbox(RG, 8, 1.6, 5.6, M.rugPlain, 262, 19.4, 40, -.15, .4, .3);
          artFrame(RG, 240, 28, 33.4, 48, 34, M.artA, 0);
          /* exposed beam with a linear pendant over the table */
          pbox(RG, 210, 4.2, 5, M.walnutDark, 225, 58, 102);
          rod(RG, M.brass, 230, 50.4, 102, 230, 58, 102, .4);
          rod(RG, M.brass, 274, 50.4, 102, 274, 58, 102, .4);
          noShadow(sbox(RG, 58, 2, 3.6, M.lampWarm, 252, 48.4, 102, 0, 1, .5));
          glow(RG, 252, 49, 102, 26, .38);
          /* open staircase along the left wall, glass balustrade */
          for (var si = 0; si < 11; si++) {
            sbox(RG, 30, 1.8, 9.6, M.oak, 142, (si + 1) * 4.3 - 1.8, 127 - si * 8.1, 0, .6, .35);
          }
          pbox(RG, 30, 1.8, 13, M.oak, 142, 45.5, 36);
          var shape = new T.Shape();
          shape.moveTo(0, 0); shape.lineTo(97, 0); shape.lineTo(97, 51); shape.lineTo(0, 9); shape.closePath();
          var balu = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .8, bevelEnabled: false }), M.glassRail);
          balu.rotation.y = Math.PI / 2;
          balu.position.set(157.3, .2, 127);
          RG.add(balu);
          rod(RG, M.brass, 157.9, 9.4, 126, 157.9, 51.2, 31, .7);
          plant(RG, 316, 154, .85, 'tall');
        }

        /* ===== Primary bath ===== */
        if (roomsById.bath) {
          pbox(RG, 64, 54, 1.4, M.counter, 374, 1, 33.2);
          pbox(RG, 58, 1.6, 58, M.bathTile, 372, 0, 62);
          noShadow(pbox(RG, 59.5, 42, .8, M.glass, 372.9, 1.6, 92));
          noShadow(pbox(RG, .8, 42, 60, M.glass, 403, 1.6, 62));
          pbox(RG, 1.6, 42, 1.6, M.blackMetal, 403, 1.6, 92);
          pbox(RG, 60, 1.2, 1.8, M.brass, 373, 43.6, 92);
          pbox(RG, 1.8, 1.2, 60, M.brass, 403, 43.6, 62);
          rod(RG, M.brass, 372, 50, 32.8, 372, 50, 58, .7);
          cyl(RG, 5.6, 5.6, .8, M.brass, 372, 49.3, 58, 20);
          pbox(RG, 6, 1.2, 18, M.walnut, 346.4, 26, 54);
          cyl(RG, 1.2, 1.2, 4.2, M.potLight, 346.4, 27.2, 50, 10);
          cyl(RG, 1, 1, 3.4, M.fabricOchre, 346.4, 27.2, 57, 10);

          /* freestanding oval tub, timber tray, floor filler */
          var tubPts = [[0, 0], [9.6, 0], [12.2, 2.2], [13, 8], [12.6, 13.4], [11.8, 15.2], [10.8, 15.2], [10.4, 12.8], [10, 8], [9.6, 3.8], [0, 3.4]];
          var tubGeo = new T.LatheGeometry(tubPts.map(function (p) { return new T.Vector2(p[0], p[1]); }), 36);
          var tubG = at(RG, 364, 121, 0);
          tubG.scale.set(1.1, 1, 2.15);
          var tub = new T.Mesh(tubGeo, M.ceramic2);
          tub.castShadow = true; tub.receiveShadow = true;
          tubG.add(tub);
          sbox(RG, 30, 1.4, 9.5, M.walnut, 364, 15.4, 121, 0, .6, .4);
          noShadow(cyl(RG, 1.8, 1.8, 3, M.lampWarm, 372, 16.8, 121, 12));
          glow(RG, 372, 20.2, 121, 11, .45);
          rod(RG, M.brass, 382, 0, 132, 382, 27, 132, .6);
          rod(RG, M.brass, 382, 27, 132, 376, 27, 130, .6);
          rod(RG, M.brass, 376, 27, 130, 376, 23, 130, .6);
          cyl(RG, 1.4, 1.6, .6, M.brass, 382, 0, 132, 12);
          var stool = at(RG, 396, 150, 0);
          cyl(stool, 7.4, 6.6, 1.6, M.walnut, 0, 9.4, 0, 18);
          [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (p) { rod(stool, M.walnutDark, p[0] * 5.6, 0, p[1] * 5.6, p[0] * 4.2, 9.4, p[1] * 4.2, .5); });
          sbox(stool, 11, 2.8, 11, M.towel, 0, 11, 0, .1, .8, .8);
          sbox(stool, 10.4, 2.4, 10, M.towel, 0, 13.8, 0, -.12, .8, .8);

          /* floating walnut vanity, twin basins, halo mirror, sconces */
          sbox(RG, 20, 12.5, 86, M.walnut, 468, 8, 93, 0, .8, .5);
          sbox(RG, 22.5, 2.5, 90, M.counter, 467.4, 20.5, 93, 0, .5, .4);
          for (var vd = 0; vd < 4; vd++) pbox(RG, .6, .8, 18, M.brass, 457.3, 17.2, 62 + vd * 20.7);
          noShadow(pbox(RG, 1.2, 1, 80, M.strip, 462, 7.4, 93));
          [72, 114].forEach(function (bz) {
            var bs = new T.Mesh(new T.CylinderGeometry(8.4, 6.2, 5, 26, 1, true), M.ceramic2);
            bs.position.set(466.5, 25.5, bz); bs.castShadow = true; RG.add(bs);
            cyl(RG, 6.2, 6.2, .5, M.ceramic, 466.5, 23.05, bz, 26);
            rod(RG, M.brass, 472.5, 23, bz, 472.5, 33.5, bz, .6);
            rod(RG, M.brass, 472.5, 33.5, bz, 466.5, 34.6, bz, .6);
            rod(RG, M.brass, 466.5, 34.6, bz, 466.5, 31, bz, .5);
          });
          var ring = new T.Mesh(new T.RingGeometry(17.2, 20.4, 48), M.strip);
          ring.rotation.y = -Math.PI / 2; ring.position.set(477.1, 42, 93); RG.add(ring);
          var mirror = new T.Mesh(new T.CircleGeometry(17.2, 48), M.mirror);
          mirror.rotation.y = -Math.PI / 2; mirror.position.set(476.7, 42, 93); RG.add(mirror);
          glow(RG, 468, 42, 93, 32, .16);
          [56, 130].forEach(function (sz2) {
            pbox(RG, 1, 9, 4.6, M.brass, 477, 29.5, sz2);
            rod(RG, M.brass, 477, 34, sz2, 475.6, 34, sz2, .4);
            globeLamp(RG, 475.2, 34, sz2, 2.2, 24);
          });
          plant(RG, 452, 46, .7, 'bush');
          cyl(RG, 1.8, 2.4, 6, M.ceramic, 470, 23, 134, 12);
          rod(RG, M.walnutDark, 470, 29, 134, 468, 38, 135, .3);
        }

        /* ===== Front garden & entry ===== */
        if (roomsById.garden) {
          pbox(RG, 362, .7, 42, M.pavers, 300, .02, 353);
          pbox(RG, 46, .7, 78, M.pavers, 246, .02, 412);
          /* raised lit plunge pool */
          sbox(RG, 144, 4.2, 74, M.wallCap, 505, 0, 394, 0, 1, .5);
          var pw = new T.Mesh(new T.PlaneGeometry(128, 58), M.water);
          pw.rotation.x = -Math.PI / 2; pw.position.set(505, 4.32, 394); pw.receiveShadow = true; RG.add(pw);
          pbox(RG, 132, .8, 2.6, M.brass, 505, 4.1, 363.6);
          pbox(RG, 132, .8, 2.6, M.brass, 505, 4.1, 424.4);
          pbox(RG, 2.6, .8, 63.4, M.brass, 439.6, 4.1, 394);
          pbox(RG, 2.6, .8, 63.4, M.brass, 570.4, 4.1, 394);
          glow(RG, 505, 5.6, 394, 104, .18, 0x8fe0d6);
          /* two loungers and a drink table */
          makeLounger(RG, 302, 410, 0);
          makeLounger(RG, 334, 410, 0);
          var gt = at(RG, 360, 430, 0);
          cyl(gt, 6.4, 6.4, 1.4, M.walnut, 0, 12.6, 0, 18);
          cyl(gt, .7, .7, 12.6, M.brass, 0, 0, 0, 10);
          cyl(gt, 2.6, 3, .6, M.brass, 0, 0, 0, 14);
          cyl(gt, 1.6, 1.3, 3.2, M.ceramic, 2, 14, 1, 10);
          /* planters, shrubs and two small trees */
          sbox(RG, 76, 9, 12, M.wallCap, 80, 0, 337, 0, .8, .4); shrubs(RG, 48, 112, 337, 3, .8);
          sbox(RG, 118, 9, 12, M.wallCap, 541, 0, 337, 0, .8, .4); shrubs(RG, 486, 596, 337, 4, .8);
          sbox(RG, 86, 7, 24, M.wallCap, 134, 0, 408, 0, .8, .4); shrubs(RG, 96, 172, 408, 3, .85);
          sbox(RG, 80, 7, 26, M.wallCap, 394, 0, 428, 0, .8, .4); shrubs(RG, 358, 430, 428, 3, .85);
          tree(RG, 68, 346, .9);
          tree(RG, 68, 430, .85);
          /* entry planters, bollard lamps and door mat */
          sbox(RG, 26, 9, 20, M.wallCap, 194, 0, 342, 0, .8, .4); shrubs(RG, 184, 204, 342, 2, .65);
          sbox(RG, 26, 9, 20, M.wallCap, 298, 0, 342, 0, .8, .4); shrubs(RG, 288, 308, 342, 2, .65);
          bollard(RG, 172, 356);
          bollard(RG, 320, 356);
          pbox(RG, 40, .8, 10, M.counter, 246, .4, 334);
          /* glass railing round the terrace edge, open at the entry */
          railRun(RG, 42, 449, 300, 449);
          railRun(RG, 360, 449, 598, 449);
          railRun(RG, 41, 331, 41, 449);
          railRun(RG, 599, 331, 599, 449);
          bollard(RG, 300, 449, 20);
          bollard(RG, 360, 449, 20);
        }

        /* warm room lights + pool light */
        warm(0xffc98e, 1.0, 220, 326, 48, 258);
        warm(0xffcf9c, .9, 190, 252, 46, 102);
        warm(0xfff0dc, .9, 180, 432, 42, 96);
        warm(0xffd2a0, .7, 200, 402, 28, 372);
        var poolLight = new T.PointLight(0x7fd8cc, .45, 130, 1.5);
        poolLight.position.set(505, 18, 394);
        RG.add(poolLight);
      }
    }

    function positionCamera() {
      if (!camera || !orbit) return;
      var asp = camera.aspect || 1.6;
      var pull = asp < 1.5 ? Math.pow(1.5 / asp, 0.7) : 1; /* keep the whole house in frame on tall screens */
      var sp = Math.sin(orbit.phi), r = orbit.radius * pull, tg = orbit.target;
      camera.position.set(
        tg.x + r * sp * Math.sin(orbit.theta),
        tg.y + r * Math.cos(orbit.phi),
        tg.z + r * sp * Math.cos(orbit.theta)
      );
      camera.lookAt(tg);
    }
    function draw() {
      if (!renderer || !scene || !camera) return;
      if (!draw.fresh) {
        /* the model never moves, so the shadow map is drawn once */
        draw.fresh = true;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
      }
      /* room labels stay on the overview, and step aside when the view zooms into a room */
      var showLabels = !!orbit && orbit.radius > orbit.baseRadius * 0.82;
      for (var li = 0; li < labels.length; li++) labels[li].visible = showLabels;
      positionCamera();
      renderer.render(scene, camera);
    }
    function clearFocus() { if (focusMesh) focusMesh.visible = false; }
    function focusRoom(rid) {
      var room = roomsById[rid];
      if (!room || !orbit) return;
      var R = PLAN.roomRect(room);
      var wx = R.x + R.w / 2 - orbit.cx, wz = R.y + R.d / 2 - orbit.cz;
      var rad = clamp(Math.max(R.w, R.d) * 1.16, 200, orbit.baseRadius * 1.06);
      tweenTo({ theta: orbit.theta, phi: 0.78, radius: rad, tx: wx, ty: room.outdoor ? 8 : 18, tz: wz }, 750);
      if (focusMesh) {
        focusMesh.geometry.dispose();
        focusMesh.geometry = new T.PlaneGeometry(Math.max(4, R.w - 5), Math.max(4, R.d - 5));
        focusMesh.position.set(R.x + R.w / 2, 3.35, R.y + R.d / 2);
        focusMesh.visible = true;
      }
    }
    function setView(name) {
      var v = VIEWS[name];
      if (!v || !orbit) return false;
      clearFocus();
      tweenTo({ theta: v.theta, phi: v.phi, radius: orbit.baseRadius * v.zoom, tx: 0, ty: 16, tz: 0 }, 700);
      return true;
    }
    function tweenTo(to, dur) {
      if (!orbit) return;
      orbit.auto = false;
      if (reduced || !dur) {
        orbit.theta = to.theta; orbit.phi = to.phi; orbit.radius = to.radius;
        orbit.target.set(to.tx, to.ty, to.tz);
        tween = null;
        draw();
        return;
      }
      var d = to.theta - orbit.theta;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      tween = {
        t0: (window.performance && performance.now ? performance.now() : Date.now()), dur: dur, dTheta: d,
        from: { theta: orbit.theta, phi: orbit.phi, radius: orbit.radius, tx: orbit.target.x, ty: orbit.target.y, tz: orbit.target.z },
        to: to
      };
    }
    function tick(now) {
      if (!active) { loopRaf = 0; return; }
      loopRaf = window.requestAnimationFrame(tick);
      if (tween && orbit) {
        var t = Math.min(1, Math.max(0, ((now || 0) - tween.t0) / tween.dur));
        var e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        var f = tween.from, to = tween.to;
        orbit.theta = f.theta + tween.dTheta * e;
        orbit.phi = f.phi + (to.phi - f.phi) * e;
        orbit.radius = f.radius + (to.radius - f.radius) * e;
        orbit.target.set(f.tx + (to.tx - f.tx) * e, f.ty + (to.ty - f.ty) * e, f.tz + (to.tz - f.tz) * e);
        if (t >= 1) tween = null;
      } else if (orbit && orbit.auto && !drag && !pinch && !reduced) {
        orbit.theta += 0.0011;
      }
      draw();
    }
    function startLoop() { if (!loopRaf && active) loopRaf = window.requestAnimationFrame(tick); }
    function stopLoop() { if (loopRaf) { window.cancelAnimationFrame(loopRaf); loopRaf = 0; } }
    function resize() {
      if (!renderer || !opt.stage) return;
      var w = opt.stage.clientWidth, h = opt.stage.clientHeight;
      if (!w || !h) return;
      if (size.w === w && size.h === h) return;
      size.w = w; size.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    }
    function orbitKey(dTheta, dPhi) {
      if (!orbit) return;
      orbit.auto = false; tween = null;
      orbit.theta += dTheta;
      if (dPhi) orbit.phi = clamp(orbit.phi + dPhi, 0.22, 1.32);
      draw();
    }
    function zoomKey(f) {
      if (!orbit) return;
      orbit.auto = false; tween = null;
      orbit.radius = clamp(orbit.radius * f, orbit.min, orbit.max);
      draw();
    }
    function pick(e) {
      if (!raycaster || !camera) return;
      var rect = opt.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      var ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera({ x: nx, y: ny }, camera);
      var hits = raycaster.intersectObjects(pickables, false);
      if (!hits.length) return;
      var u = hits[0].object.userData || {};
      if (u.vpId && opt.onPickVp) { opt.onPickVp(u.vpId); return; }
      if (u.roomId && opt.onPickRoom) opt.onPickRoom(u.roomId);
    }
    function bindEvents() {
      var cv = opt.canvas;
      cv.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        if (orbit) orbit.auto = false;
        tween = null;
        if (opt.onOrbit) opt.onOrbit();
        if (pointers.size === 1) drag = { id: e.pointerId, moved: 0, t: Date.now() };
        else if (pointers.size === 2) {
          drag = null;
          var pts = Array.from(pointers.values());
          pinch = { d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), r0: orbit ? orbit.radius : 1 };
        }
      });
      cv.addEventListener('pointermove', function (e) {
        if (!pointers.has(e.pointerId)) return;
        var prev = pointers.get(e.pointerId);
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinch && pointers.size === 2 && orbit) {
          var pts = Array.from(pointers.values());
          var d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (pinch.d0 > 0) orbit.radius = clamp(pinch.r0 * pinch.d0 / Math.max(1, d), orbit.min, orbit.max);
          draw();
          return;
        }
        if (drag && e.pointerId === drag.id && orbit) {
          var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
          drag.moved += Math.abs(dx) + Math.abs(dy);
          orbit.theta -= dx * 0.007;
          orbit.phi = clamp(orbit.phi - dy * 0.005, 0.22, 1.32);
          draw();
        }
      });
      function end3(e) {
        if (!pointers.has(e.pointerId)) return;
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinch = null;
        if (drag && e.pointerId === drag.id) {
          var d = drag;
          drag = null;
          if (d.moved < 6 && Date.now() - d.t < 600 && e.type === 'pointerup') pick(e);
        }
        if (pointers.size === 1) {
          var rest = Array.from(pointers.entries())[0];
          drag = { id: rest[0], moved: 10, t: 0 };
        }
      }
      cv.addEventListener('pointerup', end3);
      cv.addEventListener('pointercancel', end3);
      cv.addEventListener('wheel', function (e) {
        if (!orbit || !active) return;
        e.preventDefault();
        orbit.auto = false; tween = null;
        orbit.radius = clamp(orbit.radius * (e.deltaY > 0 ? 1.09 : 0.92), orbit.min, orbit.max);
        draw();
      }, { passive: false });
    }

    return {
      views: ['corner', 'top', 'front'],
      init: function () {
        if (renderer) return true;
        if (!root.THREE) return false;
        var rnd;
        try {
          rnd = new T.WebGLRenderer({ canvas: opt.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
        } catch (err) { return false; }
        try { buildScene(rnd); } catch (err2) {
          if (root.console && root.console.warn) root.console.warn('Dollhouse could not start:', err2);
          renderer = null; scene = null; camera = null; orbit = null;
          return false;
        }
        return true;
      },
      setActive: function (on) {
        active = !!on;
        if (active) { resize(); startLoop(); draw(); }
        else { stopLoop(); tween = null; pointers.clear(); drag = null; pinch = null; }
      },
      resize: resize,
      setView: setView,
      focusRoom: focusRoom,
      clearFocus: clearFocus,
      orbitKey: orbitKey,
      zoomKey: zoomKey,
      redraw: draw,
      isReady: function () { return !!renderer; }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
