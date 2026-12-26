# MARQUE site rules

Short list of rules for anyone, or any AI helper, who changes this website.
Read this first. It is easier than reading the long log.

## What this site is

- Plain HTML, CSS and small vanilla JavaScript.
- It sits on GitHub Pages. The home page is `index.html`.
- No React. No build step. No bundler. No CMS. No npm packages.
- Do not add a framework, a tool or a paid service.

## Fonts

Use only these two fonts:

- **DM Serif Display** for big headings.
- **Manrope** for body text and small labels.

Do not add new fonts to a page.

## Colors

Use only these four colors, plus white and near-black shades already in the CSS:

- `#171C19` midnight charcoal
- `#29382F` deep olive
- `#F1EBDD` warm ivory
- `#B39A70` champagne bronze

Never use lime green. Never use black-and-gold. The old tan colors `#C6A15B` and `#C6AE85` are not brand colors. Replace them with `#B39A70` over time.

## Prices never change

- Graphics: **$49** one-time, per listing.
- Complete: **$99** one-time, per listing.
- Standard: **$149** one-time, per listing.

The price is for one listing, paid once. Prices never change unless Jayden says so.
The same three prices must match in these files: `index.html`, `services.html`, `request.html`, and `llms.txt`.
The demo home price `$289,900` is only sample data for the fictional house. Do not change it.

## The 3D walkthrough rule

Write this sentence the same way as the home page: **"The walkthrough is a demo and is not part of a package."**
Keep it until Jayden says otherwise. The 3D walkthrough is only a demo. It is not sold in Graphics, Complete or Standard.

## Samples and links

- Mark every sample file, image and video with **SAMPLE / DEMO**. The demo home is fictional.
- No free samples. Do not promise a free sample or a free test.
- Links go to the home page only (`index.html`). Do not add links to other websites. Keep the contact links that are already on the site (email, Facebook, PayPal, Venmo).
- No payment is collected on the site. PayPal and Venmo are only mentioned after the price is confirmed in writing.

## Before a commit

Run `node scripts/check-site.mjs` (or let the git hook run it).
A tan color warning is only a note. Fix errors before you commit.
