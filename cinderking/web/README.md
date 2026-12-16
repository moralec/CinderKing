# web/

The test site's page (https://aoa.ag-insights.co.uk, Netlify). It is not shipped to the handheld: `npm run ship` copies only
`data/` and `assets/`, and its index.html is the engine's bundle page (what Powerboat opens).

Deploy (since 13 Dec, engine audit A3): `npm run web` in cinderking/ builds `../engine/ship-web`, the same minified build with this
page as its index.html; then `npx -y netlify-cli deploy --prod --dir ../engine/ship-web --site <site id>` (ask the author first;
site id in the project memory). No hand copy any more.

What it adds to ship/index.html: robots noindex, and the loading screen `#boot` (the title art, a bar the engine moves through
`data-stage` = screen, content, ready, then "Tap to start" or "Press any key to start" with the keys on a desktop). The engine
waits for that first press before the title, so the browser lets the title's tune play from its start (main.js startGate).
When ship/index.html changes (engine/index-bundle.html), carry the change over here.

The fights game (since 16 Dec, the author: "deploy the arena so I test them one by one ... as a separate game"): its own Netlify
site, https://aldermoor-fights.netlify.app (site id c24241be-0b69-4f4f-980d-39d371323e0c, AG Insights team). The same `npm run web`
build, copied out, with `<script>globalThis.CK_ARENA = true;</script>` before the Phaser script in its index.html (the game opens on
the fights menu, engine/pages/practice.js) and its title "Ashes of Aldermoor: the fights"; then the same netlify deploy with that
folder and this site id. Ask the author first, as for the test site.
