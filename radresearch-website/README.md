# RadResearch

Your Research Companion in Medical Imaging. A free toolkit for radiology and medical imaging researchers: idea generator, studies finder (PubMed, Europe PMC, Crossref, OpenAlex), literature review organizer, gap assistant, 8 calculators, reference generator and a local research library.

No backend, no accounts, no paid services. Everything runs in the browser. Library data is saved in the visitor's own browser (localStorage) and does not sync between devices.

## What is in this folder

- `dist/` the built website, ready to upload anywhere (static files).
- `radresearch-standalone.html` the whole site in one file. Double-click to open it in Chrome or Safari. Use this for a quick look.
- `src/`, `index.html`, `package.json`, `vite.config.js` the source project (React + Vite).

Note: `dist/index.html` must be served from a web host. It will not work by double-clicking, because browsers block module scripts on file:// pages. Use the standalone file for that.

## Deploy free (pick one)

### Option 1: Netlify drag and drop (fastest, no Git needed)
1. Go to https://app.netlify.com/drop and sign in.
2. Drag the `dist` folder onto the page. You get a live link in seconds.

### Option 2: GitHub Pages
1. Create a new repository on GitHub, for example `radresearch`.
2. Upload the contents of this folder (without `node_modules`). Use "Add file > Upload files" or git push.
3. Easiest way: upload only the **contents of `dist/`** to the repository root, then go to Settings > Pages, choose "Deploy from a branch", branch `main`, folder `/ (root)`, and Save.
4. After a minute your site is at `https://YOUR-USERNAME.github.io/radresearch/`.

### Option 3: Vercel
1. Push this folder to GitHub (step 1 and 2 above, uploading the full project).
2. Go to https://vercel.com/new, import the repository, and click Deploy. Vercel detects Vite automatically (build command `npm run build`, output `dist`).

## Run or build locally (optional, needs Node.js 18+)
```
npm install
npm run dev       # development server
npm run build     # creates dist/
```

## Notes
- Live search needs internet. All four sources are called straight from the browser. OpenAlex has a shared free daily limit and may refuse some requests; the page says so and still shows the other sources.
- The optional AI helper uses the free Pollinations service. It sends the typed text to a third party. Never enter patient data.
- Arabic covers the interface. Generated titles, formulas and reference styles stay in English.
- Sample size results are guidance. Confirm the design and assumptions with a statistician.
