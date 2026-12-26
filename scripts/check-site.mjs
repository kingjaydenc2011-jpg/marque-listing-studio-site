/* MARQUE site check. Run from the repo root:  node scripts/check-site.mjs
   Uses only built-in Node. No install, no network.
   Errors stop the commit. Warnings print but never stop the commit. */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];
const err = (file, line, msg) => errors.push((line ? file + ':' + line + ': ' : file + ': ') + msg);
const warn = (file, line, msg) => warnings.push((line ? file + ':' + line + ': ' : file + ': ') + msg);
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const lines = (rel) => read(rel).split(/\r?\n/);

/* ---------- 1. Links and alt text on the public root pages ---------- */
const PAGES = ['index.html', 'services.html', 'request.html', 'walkthrough.html', 'alderwood.html', '404.html'];
const idCache = {};
function idsIn(rel) {
  if (idCache[rel]) return idCache[rel];
  const set = new Set();
  if (fs.existsSync(path.join(root, rel))) {
    const html = read(rel);
    for (const m of html.matchAll(/\bid="([^"]+)"/g)) set.add(m[1]);
  }
  return (idCache[rel] = set);
}
function isLocal(ref) {
  if (!ref) return false;
  if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(ref)) return false;
  if (ref.includes('${') || ref.startsWith('__')) return false;
  return true;
}
for (const page of PAGES) {
  const html = read(page);
  const pageLines = html.split(/\r?\n/);
  pageLines.forEach((text, i) => {
    const no = i + 1;
    for (const m of text.matchAll(/<img\b[^>]*>/gi)) {
      if (!/\balt\s*=/i.test(m[0])) err(page, no, 'image has no alt text: ' + m[0].slice(0, 60));
    }
    for (const m of text.matchAll(/\b(?:href|src)="([^"]+)"/gi)) {
      const ref = m[1].trim();
      if (!isLocal(ref)) continue;
      const [beforeHash, hash] = ref.split('#');
      let target = beforeHash.split('?')[0];
      if (target.startsWith('/marque-listing-studio-site/')) target = target.slice('/marque-listing-studio-site/'.length);
      else if (target.startsWith('/')) continue;
      const base = target ? path.posix.normalize(path.posix.join(path.posix.dirname(page), target)) : page;
      let targetRel = target ? path.join(base) : page;
      const full = path.join(root, targetRel);
      let isDir = false;
      if (!fs.existsSync(full)) {
        err(page, no, 'link points to a file that is not in the repo: ' + ref);
        continue;
      }
      if (fs.statSync(full).isDirectory()) {
        isDir = true;
        targetRel = path.posix.join(targetRel, 'index.html');
        if (!fs.existsSync(path.join(root, targetRel))) {
          err(page, no, 'link points to a folder with no index.html: ' + ref);
          continue;
        }
      }
      if (hash && !isDir && /\.html?$/i.test(targetRel)) {
        if (!idsIn(targetRel).has(hash)) err(page, no, 'link points to a missing place on ' + targetRel + ': #' + hash);
      }
    }
  });
}

/* ---------- 2. Prices and package details ---------- */
const PRICE_FILES = ['index.html', 'services.html', 'request.html', 'llms.txt'];
const PACKAGES = {
  Graphics: {
    price: 49,
    days: 1,
    revisions: 1,
    keys: ['flyer', 'square', 'vertical', 'zip'],
  },
  Complete: {
    price: 99,
    days: 2,
    revisions: 2,
    keys: ['everything in graphics', 'vertical', 'widescreen', 'poster'],
  },
  Standard: {
    price: 149,
    days: 1,
    revisions: 2,
    keys: ['everything in complete', 'presentation page', 'qr'],
  },
};
// Allowed dollar amounts in the price files: the three package prices and the fictional demo home price.
const ALLOWED = new Set(['49', '99', '149', '289900']);

function money(n) {
  return Number(String(n).replace(/,/g, ''));
}

// 2a. Any other dollar amount on these pages is a wrong price.
for (const file of PRICE_FILES) {
  lines(file).forEach((text, i) => {
    for (const m of text.matchAll(/\$([0-9][0-9,]*)/g)) {
      const n = money(m[1]);
      if (!ALLOWED.has(String(n))) err(file, i + 1, 'unexpected price $' + m[1]);
    }
  });
}

// 2b. Package name next to a price must be the fixed price (e.g. "Graphics $49", "Complete ($99)").
for (const file of PRICE_FILES) {
  lines(file).forEach((text, i) => {
    for (const [pkg, info] of Object.entries(PACKAGES)) {
      const re = new RegExp('\\b' + pkg + '\\b\\s*(?:from\\s+)?[\\(—–\\-:]?\\s*\\$([0-9][0-9,]*)', 'gi');
      for (const m of text.matchAll(re)) {
        if (money(m[1]) !== info.price) err(file, i + 1, pkg + ' shows $' + m[1] + ', must be $' + info.price);
      }
    }
  });
}

// 2c. Each price file must still show all three packages with their fixed price.
for (const file of PRICE_FILES) {
  const text = read(file);
  for (const [pkg, info] of Object.entries(PACKAGES)) {
    const re = new RegExp('\\b' + pkg + '\\b\\s*(?:from\\s+)?[\\(—–\\-:]?\\s*\\$' + info.price + '\\b', 'gi');
    if (!re.test(text)) err(file, 0, pkg + ' with $' + info.price + ' is missing');
  }
}

// 2d. Package details must not drift (price, turnaround, revisions, core files).
function checkPackage(pkg, text, file, line, place) {
  const info = PACKAGES[pkg];
  const low = text.toLowerCase();
  const priceMatch = low.match(/\$([0-9][0-9,]*)/);
  if (!priceMatch) err(file, line, place + ' ' + pkg + ' has no price');
  else if (money(priceMatch[1]) !== info.price) {
    err(file, line, place + ' ' + pkg + ' price is $' + priceMatch[1] + ', must be $' + info.price);
  }
  for (const key of info.keys) {
    if (!low.includes(key)) err(file, line, place + ' ' + pkg + ' is missing "' + key + '"');
  }
  const flat = low.replace(/\bone\b/g, '1').replace(/\btwo\b/g, '2');
  const day = flat.match(/(\d+)\s*business\s*day/);
  if (!day) err(file, line, place + ' ' + pkg + ' has no turnaround');
  else if (Number(day[1]) !== info.days) {
    err(file, line, place + ' ' + pkg + ' turnaround is ' + day[1] + ' business day(s), must be ' + info.days);
  }
  const rev = flat.match(/(\d+)\s*revision/);
  if (!rev) err(file, line, place + ' ' + pkg + ' has no revision count');
  else if (Number(rev[1]) !== info.revisions) {
    err(file, line, place + ' ' + pkg + ' revisions is ' + rev[1] + ', must be ' + info.revisions);
  }
}

// Home page cards
{
  const html = read('index.html');
  const blocks = [...html.matchAll(/<article class="pk[^"]*"[\s\S]*?<\/article>/g)];
  const found = new Set();
  for (const b of blocks) {
    const name = (b[0].match(/<h3>([^<]+)<\/h3>/) || [])[1];
    if (!name || !PACKAGES[name]) continue;
    found.add(name);
    const line = html.slice(0, b.index).split('\n').length;
    checkPackage(name, b[0], 'index.html', line, 'home card:');
  }
  for (const pkg of Object.keys(PACKAGES)) if (!found.has(pkg)) err('index.html', 0, 'home card for ' + pkg + ' is missing');
}

// Services page cards
{
  const html = read('services.html');
  const blocks = [...html.matchAll(/<article class="svc-package[^"]*"[\s\S]*?<\/article>/g)];
  const found = new Set();
  for (const b of blocks) {
    const name = (b[0].match(/svc-package-name">([^<]+)</) || [])[1];
    if (!name || !PACKAGES[name]) continue;
    found.add(name);
    const line = html.slice(0, b.index).split('\n').length;
    checkPackage(name, b[0], 'services.html', line, 'services card:');
  }
  for (const pkg of Object.keys(PACKAGES)) if (!found.has(pkg)) err('services.html', 0, 'services card for ' + pkg + ' is missing');
}

// llms.txt package lines
{
  lines('llms.txt').forEach((text, i) => {
    const m = text.match(/^- (Graphics|Complete|Standard)\b/);
    if (m) checkPackage(m[1], text.slice(1), 'llms.txt', i + 1, 'llms line:');
  });
}

// Structured data (JSON-LD) on the home page
{
  const html = read('index.html');
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!m) err('index.html', 0, 'JSON-LD block is missing');
  else {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch (e) {
      err('index.html', 0, 'JSON-LD is not valid JSON: ' + e.message);
    }
    if (data) {
      const graph = Array.isArray(data['@graph']) ? data['@graph'] : [data];
      const studio = graph.find((n) => n.makesOffer) || {};
      if (studio.priceRange !== '$49 to $149') {
        err('index.html', 0, 'JSON-LD priceRange is "' + studio.priceRange + '", must be "$49 to $149"');
      }
      const offers = studio.makesOffer || [];
      for (const [pkg, info] of Object.entries(PACKAGES)) {
        const offer = offers.find((o) => o.name === pkg);
        if (!offer) {
          err('index.html', 0, 'JSON-LD offer for ' + pkg + ' is missing');
          continue;
        }
        if (Number(offer.price) !== info.price) {
          err('index.html', 0, 'JSON-LD ' + pkg + ' price is ' + offer.price + ', must be ' + info.price);
        }
        const d = String(offer.description || '').toLowerCase();
        for (const key of info.keys) {
          if (!d.includes(key)) err('index.html', 0, 'JSON-LD ' + pkg + ' description is missing "' + key + '"');
        }
      }
    }
  }
}

/* ---------- 3. Brand color warnings (warn only, never fail) ---------- */
function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '.git' || name === 'vendor' || name === 'node_modules') continue;
    const full = path.join(dir, name);
    const st = fs.lstatSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (name.endsWith('.css')) out.push(path.relative(root, full).split(path.sep).join('/'));
  }
  return out;
}
// Known, on-purpose tan colors. These print a NOTE, not a warning. Any other tan color still warns.
const ALLOWED_TAN = [
  { file: 'walkthrough.css', line: 70, reason: 'floor plan "you are here" room highlight, kept darker amber on purpose' },
  { file: 'premium.css', line: 196, reason: 'floor plan "you are here" room highlight, kept darker amber on purpose' },
  { file: 'index-v2.css', reason: 'inactive file, no live page loads it' },
  { file: 'tour3d/src/tour.css', reason: 'build source, not loaded by any live page' },
];
const notes = [];
for (const file of walk(root)) {
  lines(file).forEach((text, i) => {
    const m = text.match(/#(?:c6a15b|c6ae85)\b/i);
    if (!m) return;
    const allow = ALLOWED_TAN.find((a) => a.file === file && (a.line === undefined || a.line === i + 1));
    if (allow) notes.push(file + ':' + (i + 1) + ': ' + m[0] + ' allowed - ' + allow.reason);
    else warn(file, i + 1, 'off-brand tan ' + m[0] + ' - use #B39A70 (warning only)');
  });
}

/* ---------- Report ---------- */
for (const n of notes) console.log('NOTE  ' + n);
for (const w of warnings) console.log('WARN  ' + w);
for (const e of errors) console.log('FAIL  ' + e);
console.log('');
console.log('MARQUE site check: ' + errors.length + ' error(s), ' + warnings.length + ' warning(s).');
if (errors.length === 0) console.log('PASS - prices, package details, links and alt text are fine.');
else console.log('FAIL - fix the errors above. Warnings do not stop the commit.');
if (errors.length) process.exitCode = 1;
