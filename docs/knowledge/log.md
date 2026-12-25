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
