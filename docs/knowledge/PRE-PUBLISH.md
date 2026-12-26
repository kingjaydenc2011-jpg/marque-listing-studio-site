# Pre-publish checklist

Read this before you push a change to the MARQUE site. It takes about 2 minutes.

## 1. Run the site check

From the repo root:

```
node scripts/check-site.mjs
```

- It must end with `PASS - prices, package details, links and alt text are fine.`
- `WARN` lines about tan colors (`#C6A15B`, `#C6AE85`) are notes. They do not stop a commit.
- `FAIL` lines must be fixed before you commit.

To make the check run by itself before every commit, turn on the hook once on this computer:

```
git config core.hooksPath .githooks
chmod +x .githooks/pre-commit
```

The `chmod` line is only needed on Mac or Linux. On Windows, skip it.

The hook prints the same result. Warnings never block a commit.

## 2. Prices

- Graphics **$49**, Complete **$99**, Standard **$149**. One-time, per listing.
- Check these files: `index.html` (meta tags, hero facts, package cards, form, JSON-LD), `services.html`, `request.html` (meta tags, package options, note), `llms.txt`.
- The package details must stay the same: turnaround days, revisions, and the files in each package. The check script tests this.
- The demo home price `$289,900` is sample data. Leave it alone.

## 3. Walkthrough wording

- The sentence "The walkthrough is a demo and is not part of a package." must stay on `index.html`, `walkthrough.html` and `alderwood.html`.
- Every sample file, photo and video is marked `SAMPLE / DEMO`.

## 4. Contact and payment

- Email is `marque.listingstudio@gmail.com`.
- The Facebook, PayPal and Venmo links still work.
- The site says: no payment is collected on the site.

## 5. Check the live pages after you push

A push can fail. Look at the real GitHub Pages site after pushing, not just your local files:

- https://kingjaydenc2011-jpg.github.io/marque-listing-studio-site/
- https://kingjaydenc2011-jpg.github.io/marque-listing-studio-site/services.html
- https://kingjaydenc2011-jpg.github.io/marque-listing-studio-site/request.html
- https://kingjaydenc2011-jpg.github.io/marque-listing-studio-site/walkthrough.html
- https://kingjaydenc2011-jpg.github.io/marque-listing-studio-site/alderwood.html

## 6. Write it down

Add a short entry at the top of `docs/knowledge/log.md` with:

- what you changed,
- what you checked,
- what you did not check.

Later option: the same check can run on GitHub after each push with a GitHub Actions file in `.github/workflows/`. That needs Jayden's yes first.
