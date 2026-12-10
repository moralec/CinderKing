# web/

The test site's page (https://aoa.ag-insights.co.uk, Netlify). It is not shipped to the handheld: `npm run ship` copies only
`data/` and `assets/`.

Deploy: `npm run ship`, copy `../engine/ship` to a scratch folder, put `web/index.html` over its `index.html`, then
`npx -y netlify-cli deploy --prod --dir <folder> --site <site id>` (ask the author first; site id in the project memory).

What it adds to ship/index.html: robots noindex, and the loading screen `#boot` (the title art, a bar the engine moves through
`data-stage` = screen, content, ready, then "Tap to start" or "Press any key to start" with the keys on a desktop). The engine
waits for that first press before the title, so the browser lets the title's tune play from its start (main.js startGate).
When ship/index.html changes (engine/index-bundle.html), carry the change over here.
