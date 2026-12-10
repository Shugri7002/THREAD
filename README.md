# THREAD

Een cultureel ontdekplatform met gewone HTML, CSS en JavaScript.

Lees [CODE-UITLEG.md](CODE-UITLEG.md) om bestanden te vinden, pagina's aan te
passen en Cloudflare en Wikipedia te begrijpen. Het
[eindverslag](HERSTRUCTURERING.md) bevat wijzigingen, aantallen en controles.

## Lokaal oefenen

Gebruik Node.js 22 of nieuwer vanuit deze map:

```sh
node tests/preview-thread.mjs --offline-fixtures
```

Open `http://127.0.0.1:5199`. Verbindingen zijn herkenbare oefengegevens;
Wikipedia en Wikimedia kunnen wel worden aangeroepen. Stop met `Ctrl+C`.

Voor echte Cloudflare-verbindingen, met de bestaande Netlify CLI en koppeling:

```sh
netlify dev --dir . --functions netlify/functions --port 8888 --no-open
```

Open daarvoor `http://localhost:8888`. De oefenserver op poort 5199 voert de
echte Netlify-functie niet uit. Open de HTML-pagina's via de server, zodat
module-imports en aanvragen werken.

De serveromgeving moet `CLOUDFLARE_API_TOKEN` en `CLOUDFLARE_ACCOUNT_ID` bevatten.
Sleutels horen nooit in browsercode of Git. Er is geen framework of buildstap.

## Tests

```sh
node --test tests/*.test.mjs
```

Na de herstructurering slagen 89 tests. Er worden geen echte Cloudflare-aanvragen
gedaan. Volledige visuele browservergelijking is nog niet afgerond; zie het verslag.

## Definitieve structuur

```text
THREAD/
  index.html, start.html, intro.html, topic.html
  reveal.html, connection.html, route.html
  artists.html, pair.html, explore.html
  css/
    base.css                    Basis en gedeelde onderdelen
    pages.css                   Paginaopmaak en categoriekleuren
  js/
    home.js, start.js, intro.js, topic.js
    reveal.js, connection.js, route.js
    helpers.mjs, storage.mjs, images.mjs, cards.mjs, ai.mjs
    state.mjs, topics.mjs, content.mjs
    wikipedia.mjs, design.mjs, editorial.mjs
  assets/                       Afbeeldingen, lettertype en licentie
    figma/                      Bestaande ontwerpexports
  netlify/functions/
    cloudflare-connections.mjs  Beveiligde serverfunctie
  tests/                        Tests, oefenserver en ontwerpvergelijkingen
  README.md                     Snel starten
  CODE-UITLEG.md                 Handleiding per bestand en taak
  HERSTRUCTURERING.md            Verslag van de herstructurering
```

Begin voor tekstwijzigingen bij de HTML-pagina. Zoek voor vormgeving de class
in `css/base.css` of `css/pages.css`. Het paginascript staat in de head van de
HTML. De zes gedeelde modules die eerder `thread-*.mjs` heetten, staan nu met
kortere namen in `js/`; er staan geen losse website-MJS-bestanden meer in de hoofdmap.

Bestaande threads blijven onder `threadState` in de browser opgeslagen.
De oudere pagina's `artists.html`, `pair.html` en `explore.html` blijven beschikbaar.
De gegenereerde bestanden in `.netlify/` worden niet handmatig aangepast.
