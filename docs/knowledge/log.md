# MARQUE Listing Studio — change log

## 2026-12-25 — Homepage redesign ("The Launch Set" edition)

- Rebuilt `index.html` on top of `origin/main` (`0b36c3c`) with a new stylesheet `home.css` and a small script `home.js`. No new dependency, no paid service.
- Opening act: forest-green cinematic hero with the dusk demo house, an animated oversized MARQUE wordmark, staggered headline reveal, a slow zoom, pointer tilt on three sample cards and scroll parallax on the wordmark. A floating SAMPLE / DEMO tag stays on the cards.
- Product showcase: the before/after flyer reveal (`ba-reveal.js`) is kept and restyled, plus a set grid for the widescreen film, square social graphic, vertical film in a phone mockup, flyer and the Alderwood 3D demo. Both sample films load only when the visitor taps Play.
- Packages keep the real prices and features: Graphics $49, Complete $99, Standard $149. Each button links to `request.html?package=...` so the package is preselected.
- Final section keeps the working `v2Form` start request form via `form-target.js`, the email and Messenger links, and the "How to pay" links for PayPal and Venmo after written confirmation. No payment is collected on the site.
- Optimised copies of the sample images were added under `assets/home/` (about 0.8 MB total). Videos and the 24 MB+ Alderwood media are not loaded on the home page.
- Tested in the cloud browser at 1440, 768, 390 and 320 px: no sideways scroll, no console errors. Checked the menu toggle, header state, before/after controls, both film players, the start request form (empty and valid submit), the request page form, reduced motion, and that `services.html`, `request.html`, `alderwood.html`, `walkthrough.html` and `alderwood-3d/` still load with no script errors.
- Not checked: the live GitHub Pages site (this change is committed locally and not pushed), Safari, Firefox, and physical phones.

## 2026-12-25 — Homepage art direction revised ("Cinematic Home Tour")

- Applied Jayden's research to `index.html`, `home.css` and `home.js`. Route 1, "Cinematic Home Tour": the lime accent is gone. New palette: midnight charcoal `#171C19`, deep olive `#29382F`, warm ivory `#F1EBDD`, muted champagne `#B39A70`, with a darker bronze for small text on ivory so every text pair stays at 4.5:1 or better.
- Hero: graded near-black house photo (`assets/home/hero-cinematic.jpg`, plus a lighter 820 px copy for phones), soft midnight overlay, ivory serif headline at 56 px on desktop, a slow 2% scale drift over 20 s, and a gentle fade-up of the copy under 1 s. The lime wordmark, pulse dot and scroll tick were removed.
- Mockups: the three hero cards now sit on a shared 3D perspective with depth and a light pointer tilt. The vertical film now sits in a phone frame inside a graded room scene (`assets/home/room-scene.jpg`, made from the repo's own living-room photo), so it reads as a real object.
- Sections now alternate: dark hero, ivory work/showcase, dark 3D feature (moved out of the set grid), ivory packages, deep olive how-it-works, midnight closing call to action, dark footer. Section padding is 50 px on mobile and 100 px on desktop.
- Type and parts: short sans body at 16 px (17.5 px hero sub), small uppercase spaced nav, 28 to 36 px section headings, champagne fill buttons on dark, dark fill or outline buttons on light, one large primary button in the hero and the closing section. Price bullets are thin champagne rings; cards have a thin gold-toned border; step icons are thin champagne line drawings.
- Kept unchanged: prices $49 / $99 / $149, SAMPLE / DEMO on every example, the `v2Form` validator, the mailto behaviour, PayPal and Venmo links, nav links, the Alderwood walkthrough and the copy on what MARQUE makes. No new dependency, no paid service.
- Tested in the cloud browser at 1440, 1280, 1121, 1025, 768, 390 and 320 px: no sideways scroll, no script errors; header stays on one line, hero text never overflows, images load, before/after reveal, both films, mobile menu, form (empty and valid), reduced motion and all in-page anchors pass. A contrast script checked the text/background pairs.
- Not checked: the live GitHub Pages site (local only, not pushed), Safari, Firefox, physical phones, and a real speed measurement.

## 2026-12-25 — Sample 3D walkthrough rebuilt as a lit dollhouse (demo)

- Rebuilt the 3D view in `tour3d/` as a staged cutaway dollhouse drawn with the bundled Three.js r147. New source `tour3d/src/dollhouse.js`, wired through `src/shell.html`, `src/tour.css`, `src/tour.js`, `src/builder.js` and `build.mjs`; demo rebuilt with `node tour3d/build.mjs`.
- The demo now opens on the 3D dollhouse: a dark midnight stage with a giant "MAPLE" word behind the model, glass terrace railing, warm room lamps, marble kitchen island, sofa and media wall, dining table and open stair, freestanding tub with glass shower, lit plunge pool and loungers. Every material and texture is generated in code from the MARQUE palette: no image files, no paid assets, no new dependency.
- Floating pill controls over the stage, in the MARQUE palette: Corner / Top / Front view angles, a Choose a room list that flies the camera to that room, and Step inside to open its photo stop. Drag, pinch, wheel and arrow keys still turn and zoom the model; clicking a room still opens it.
- The staged furniture, lamps and pool are an illustration for the fictional demo only and are switched on by demo-only fields in `tour3d/demo-listing.json` (`"dollhouse": true`, `"word": "MAPLE"`). Real listings keep the plain cutaway. `WHAT-IT-IS.md` and `GUIDE.md` now say this.
- Kept unchanged: the home page work (`index.html`, `home.css`, `home.js`), `services.html`, `request.html`, the prices, `walkthrough.html`, `alderwood.html`, the photo tour and the SAMPLE DEMO label. The demo still falls back to the photo tour if WebGL is missing.
- Tested in the cloud browser at 1440, 390 and 320 px: the demo opens on the dollhouse with no script errors and no sideways scroll; Corner, Top and Front views, room select, Step inside, the 3D house button, drag to orbit, mobile layout and 44 px controls all checked.
- Not checked: the live site (local, not pushed), the builder's exported tour by hand after this change, Safari, Firefox, physical phones and a real speed measurement. The cloud browser's WebGL runs on ANGLE software rendering, so frame rate there is not a phone result.
