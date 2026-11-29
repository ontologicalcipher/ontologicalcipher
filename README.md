# Ontological Cipher

Static site + optional zero-dependency Node server.

## Run locally (Linux Mint)
    node server.js        # http://localhost:3000   (or open index.html with VS Code Live Server)

## Add a research paper
Put the PDF in `papers/`, then add an object to `papers.json`:
    [{"title":"Paper title","field":"Physics / Model","abstract":"One or two sentences.","url":"papers/paper.pdf","status":"Preprint"}]

## Deploy
- GitHub Pages: push everything to the repo root (`.nojekyll` is included).
- Render: new Web Service from the repo; `render.yaml` is picked up (start `node server.js`, health `/api/health`).

## Living logo video (optional)
Put `logo-loop.mp4` and `logo-loop.webm` in `assets/`, then in `index.html` change
`<div class="emblem" aria-hidden="true">` to `<div class="emblem" data-video="assets/logo-loop" aria-hidden="true">`.
Without that attribute the page makes no video requests. Data-saver and reduced-motion users always get the still image.

## Notes
- GitHub Pages cannot send custom HTTP headers; the security headers/CSP/gzip apply only when served by `server.js` (Render).
