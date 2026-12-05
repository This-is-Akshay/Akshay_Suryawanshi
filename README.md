# Akshay Suryawanshi - Portfolio Website

Source for [akshaysuryawanshi.com](https://akshaysuryawanshi.com), a static portfolio site built with vanilla HTML, CSS, and JavaScript. No frameworks or build step.

## Features

- Responsive, mobile-first layout
- Dark/light theme with system detection and a manual toggle (saved in localStorage)
- Reveal-on-scroll animations (IntersectionObserver)
- Project filtering and expandable project/experience cards
- CV download generated in the browser from base64 data (no PDF hosted)
- Strict Content Security Policy, no inline scripts, accessible markup

## File Structure

```
├── index.html          # Page content, meta tags, JSON-LD
├── styles.css          # Styles and theme variables
├── script.js           # Interactivity and CV download
├── resume-data.js      # CV as base64 (generated, see below)
├── convert_resume.py   # Encodes a CV PDF into resume-data.js
├── images/             # Profile photo, certification badges, OG image
├── scripts/og-image/   # Template + build script for images/og-image.png
├── package.json        # npm run og:build (no build step for the site itself)
├── favicon.svg, robots.txt, sitemap.xml, CNAME
```

## Running Locally

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000.

## Updating the CV

The CV is never stored as a PDF in this repository (`*.pdf` is gitignored).

1. Encode the new CV (the script verifies the round trip):
   ```bash
   python convert_resume.py path/to/cv.pdf
   ```
2. Delete the source PDF.
3. Commit the updated `resume-data.js`.

The "Download CV" buttons decode the base64 data and save it as `Akshay_Suryawanshi_CV.pdf`.

## Social Preview Image

`images/og-image.png` (the link preview on LinkedIn, WhatsApp, Slack, etc.) is rendered from `scripts/og-image/og-image.html`. The name, role, tagline and stats are read from the hero section of `index.html` at build time, so they always match the site.

```bash
npm install        # once; installs playwright-core and uses your installed Google Chrome
npm run og:build   # writes images/og-image.png (1200x630 at 2x, must stay under 1 MB)
```

After regenerating, bump the `?v=` number on the `og:image` and `twitter:image` URLs in `index.html` so social sites fetch the new image.

## Deployment

GitHub Pages publishes the `main` branch to the custom domain in `CNAME`.
