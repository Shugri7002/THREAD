# THREAD

THREAD is een cultureel ontdekplatform voor Interactive Media. Begin met een
muzikant, film, boek, kunstenaar, fotograaf of modeontwerper en ontdek nieuwe
onderwerpen via culturele verbindingen.

**Begin met [CODE-UITLEG.md](CODE-UITLEG.md).** Daar staan alle belangrijke
bestanden, de website- en AI-flow, echte codevoorbeelden, een vijfminutenpresentatie,
twintig docentvragen en het cleanupverslag van 8 december 2026.

## Lokaal oefenen

Gebruik Node.js 22 of nieuwer, vanuit deze projectmap:

```sh
node tests/preview-thread.mjs --offline-fixtures
```

Open `http://127.0.0.1:5199`. De verbindingen zijn duidelijk benoemde
testvoorbeelden. De preview leest geen sleutels en belt geen AI aan. Onbekende
onderwerpen kunnen wel openbare Wikipedia- en Wikimedia-aanvragen doen.
Stop de server met `Ctrl+C`.

Voor de echte serverfunctie, met een bestaande Netlify CLI-installatie en de
bestaande projectkoppeling:

```sh
netlify dev --dir . --functions netlify/functions --port 8888 --no-open
```

De server gebruikt `CLOUDFLARE_API_TOKEN` en `CLOUDFLARE_ACCOUNT_ID` uit de
beveiligde omgeving. Zet deze nooit in browsercode of Git. Er is geen buildstap
of framework nodig. De bestaande Netlify-koppeling is behouden.

## Controleren

```sh
node --test tests/*.test.mjs
```

De laatste controle: **86 offline tests geslaagd** en **16 JavaScript-bestanden
syntax gecontroleerd**, inclusief drie gegenereerde Netlify-bestanden. Bij de
eerdere lokale HTTP-controle zijn **387 publieke bestanden gecontroleerd**.
Imports, HTML, assets en Figma-referenties zijn meegenomen. De lokale homepage
is in Chrome geladen. De volledige browserroute en visuele controles op 360px en
390px konden niet worden afgerond; zie het verslag in de codegids.
Geen echte Cloudflare-aanvragen, commits, pushes of deployments gedaan.

## Bestanden vinden

- Pagina's: `index.html`, `start.html`, `intro.html`, `topic.html`, `reveal.html`,
  `connection.html`, `route.html`.
- Gedrag en gegevens: `thread-flow.js` en de vijf `thread-*.mjs`-modules.
- Vormgeving: `style.css`, daarna `thread-figma.css`, met afbeeldingen in `assets/`.
- AI op de server: `netlify/functions/cloudflare-connections.mjs`.
- Tests en ontwerpcontrole: `tests/`.
- Bewaarde oudere ontwerpen: `artists.html`, `pair.html`, `explore.html`.

De oudere schermen horen niet bij de actieve startroute. Ze blijven beschikbaar
voor bestaande links, werkende compatibiliteit en ontwerpvergelijking.
