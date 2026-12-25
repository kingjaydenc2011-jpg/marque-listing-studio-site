/* Build the MARQUE walkthrough files.
   Run from the repo root:  node tour3d/build.mjs
   Makes: tour3d/142-maple-hollow-demo.html, tour3d/builder.html, tour3d/142-maple-hollow-project.json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.dirname(here);
const src = path.join(here, 'src');
const read = (p) => fs.readFileSync(p, 'utf8');
const r2 = (n) => Math.round(n * 100) / 100;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const safeScript = (s) => String(s).replace(/<\/script/gi, '<\\/script');

function noscriptHtml(data) {
  const l = data.listing || {};
  const items = (data.viewpoints || []).filter((v) => v && v.photo).map((v) =>
    '<figure><img src="' + esc(v.photo) + '" alt="' + esc(v.alt || v.name || '') + '">' +
    '<figcaption><b>' + esc(v.name || '') + '</b>' + esc(v.note || '') + '</figcaption></figure>'
  ).join('\n');
  return '<noscript><div class="t-noscript"><p class="t-noscript-note">' +
    (l.badge ? '<b>' + esc(l.badge) + '.</b> ' : '') + esc(l.footnote || '') +
    ' The interactive tour needs JavaScript; the photos are below.</p>' +
    '<div class="t-noscript-grid">' + items + '</div></div></noscript>';
}

const shell = read(path.join(src, 'shell.html'));
const tourCss = read(path.join(src, 'tour.css'));
const planJs = read(path.join(src, 'plan.js'));
const threeJs = read(path.join(src, 'three.min.js'));
const dollhouseJs = read(path.join(src, 'dollhouse.js'));
const tourJs = read(path.join(src, 'tour.js'));
const builderCss = read(path.join(src, 'builder.css'));
const builderJs = read(path.join(src, 'builder.js'));
const builderShell = read(path.join(src, 'builder-shell.html'));

function buildTourHtml(data) {
  const l = data.listing || {};
  const title = (l.title || 'Walkthrough').trim();
  const desc = 'Walkthrough of ' + (l.address || title).trim() + '. ' + (l.facts || '') +
    (l.price ? ' ' + l.price + '.' : '') +
    ' Move through the rooms with the photo tour, or see the whole layout in the 3D house view.';
  let html = shell;
  html = html.replace('__TITLE__', () => esc(title + ' — Walkthrough'));
  html = html.replace('__DESC__', () => esc(desc));
  html = html.replace('__NOSCRIPT__', () => noscriptHtml(data));
  html = html.replace('/*__TOUR_CSS__*/', () => tourCss);
  html = html.replace('/*__PLAN_JS__*/', () => safeScript(planJs));
  html = html.replace('/*__THREE_JS__*/', () => safeScript(threeJs));
  html = html.replace('/*__DOLLHOUSE_JS__*/', () => safeScript(dollhouseJs));
  html = html.replace('/*__TOUR_JS__*/', () => safeScript(tourJs));
  html = html.replace('__TOUR_DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c'));
  return html;
}

/* 1. demo listing: inline the sample photos as data URLs */
const demo = JSON.parse(read(path.join(here, 'demo-listing.json')));
const project = JSON.parse(JSON.stringify(demo));
let photoBytes = 0;
for (const vp of project.viewpoints) {
  if (vp.photo && !vp.photo.startsWith('data:')) {
    const file = path.join(repo, vp.photo);
    const buf = fs.readFileSync(file);
    photoBytes += buf.length;
    vp.photo = 'data:image/jpeg;base64,' + buf.toString('base64');
  }
}
const demoHtml = buildTourHtml(project);
fs.writeFileSync(path.join(here, '142-maple-hollow-demo.html'), demoHtml);
fs.writeFileSync(path.join(here, '142-maple-hollow-project.json'), JSON.stringify(project, null, 2));

/* 2. builder: one offline HTML file that carries the player source for export */
const exportData = {
  shell,
  tourCss,
  planJs,
  threeJs,
  dollhouseJs,
  tourJs
};
let builderHtml = builderShell;
builderHtml = builderHtml.replace('/*__TOUR_CSS__*/', () => tourCss);
builderHtml = builderHtml.replace('/*__BUILDER_CSS__*/', () => builderCss);
builderHtml = builderHtml.replace('/*__PLAN_JS__*/', () => safeScript(planJs));
builderHtml = builderHtml.replace('/*__EXPORT_JSON__*/', () => JSON.stringify(exportData).replace(/</g, '\\u003c'));
builderHtml = builderHtml.replace('/*__BUILDER_JS__*/', () => safeScript(builderJs));
fs.writeFileSync(path.join(here, 'builder.html'), builderHtml);

console.log('demo html:', (demoHtml.length / 1024).toFixed(0) + ' KB', '(' + (photoBytes / 1024).toFixed(0) + ' KB of photos)');
console.log('project json:', (fs.statSync(path.join(here, '142-maple-hollow-project.json')).size / 1024).toFixed(0) + ' KB');
console.log('builder html:', (builderHtml.length / 1024).toFixed(0) + ' KB');
