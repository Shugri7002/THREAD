# Eindverslag herstructurering THREAD

Uitgevoerd op 10 december 2026. De vergelijking hieronder begint bij de
werkmap aan het begin van deze opdracht, inclusief jouw eerdere wijzigingen.
De Git-versie is dus niet als nulmeting gebruikt.

## 1. Aangepaste bestanden

- Alle tien HTML-pagina's: `index.html`, `start.html`, `intro.html`, `topic.html`,
  `reveal.html`, `connection.html`, `route.html`, `artists.html`, `pair.html`
  en `explore.html`.
- `style.css` is vereenvoudigd en verplaatst naar `css/base.css`;
  `thread-figma.css` naar `css/pages.css`.
- De zes losse modules zijn verplaatst en korter benoemd:
  `thread-state.mjs` → `js/state.mjs`, `thread-topics.mjs` → `js/topics.mjs`,
  `thread-content.mjs` → `js/content.mjs`, `thread-wikipedia.mjs` →
  `js/wikipedia.mjs`, `thread-design.mjs` → `js/design.mjs` en
  `thread-editorial.mjs` → `js/editorial.mjs`.
- De twaalf bestaande bestanden in `js/` hebben bijgewerkte imports.
  `js/intro.js` en `js/cards.mjs` hebben daarnaast bijgewerkte classnamen.
- `netlify/functions/cloudflare-connections.mjs`: uitsluitend twee importpaden.
- `tests/project-structure.test.mjs`, `tests/thread-assets.test.mjs`,
  `tests/thread-content.test.mjs`, `tests/thread-flow.test.mjs` en
  `tests/preview-thread.mjs`: nieuwe paden en broninventarisatie. De assettest
  controleert CSS-afbeeldingspaden relatief aan hun stylesheet. Eén nieuwe test
  controleert de stylesheetvolgorde zonder dubbele koppelingen.
- `README.md` en `CODE-UITLEG.md`: actuele Nederlandse uitleg.
  Dit verslag is nieuw.

Afbeeldingen, lettertypen, licenties en ontwerpregistraties zijn behouden.
De Cloudflare-test zelf is ongewijzigd. `.netlify/` is niet aangepast.

## 2. Daadwerkelijke vereenvoudiging

Zeven overbodige containers zijn verwijderd: de extra hoofdcontainer op Home,
de omhulsels rond de enige inhoudssectie op Route en Reveal en de vier
bijschriftcontainers op Connection en Pair. Drie andere divs zijn passende
`header`-elementen geworden. De resterende wrappers ondersteunen onder meer
gezamenlijk verbergen, afbeeldingsuitsnedes, draaiing en uitlijning.

Dubbele paginaclasses zijn vervangen door `site-page` en `site-body`.
Onderdelen hebben namen zoals `site-header`, `back-button`, `thread-links`,
`quick-read`, `connection-options`, `subject-pair` en `route-page`.
De oudere Explore-pagina heeft één paginaclass en één headerclass gekregen.

117 basisdeclaraties waren volledig afgedekt door de definitieve paginaopmaak
en zijn verwijderd. Daarnaast zijn herhaalde declaraties en blokken samengevoegd,
oude introductieregels met niet-bestaande variabelen verwijderd en ongebruikte
pijlregels voor de logo-only Start-header weggehaald. De vaste Start-kleur
gebruikt geen categorische `--surface`-variabele meer. Gedeelde categoriekleuren,
responsieve regels, focusmarkering en noodzakelijke uitsnedelogica blijven staan.

De paginascripts zijn niet opnieuw gerefactord. Een inhoudsvergelijking bevestigt
dat alle website-JavaScript en de serverfunctie gelijk zijn gebleven, afgezien
van imports en de twee classverwijzingen.

## 3. Oude en nieuwe mappenstructuur

Voor deze opdracht:

```text
THREAD/
  tien HTML-pagina's
  style.css
  thread-figma.css
  thread-state.mjs
  thread-topics.mjs
  thread-content.mjs
  thread-wikipedia.mjs
  thread-design.mjs
  thread-editorial.mjs
  js/                         twaalf pagina- en hulpbestanden
  assets/
  netlify/functions/cloudflare-connections.mjs
  tests/
  README.md
  CODE-UITLEG.md
  .gitignore, .git/, .idea/, .netlify/
```

Na deze opdracht:

```text
THREAD/
  index.html, start.html, intro.html, topic.html
  reveal.html, connection.html, route.html
  artists.html, pair.html, explore.html
  css/
    base.css
    pages.css
  js/
    home.js, start.js, intro.js, topic.js
    reveal.js, connection.js, route.js
    helpers.mjs, storage.mjs, images.mjs, cards.mjs, ai.mjs
    state.mjs, topics.mjs, content.mjs
    wikipedia.mjs, design.mjs, editorial.mjs
  assets/                     afbeeldingen, illustraties, lettertype en licentie
    figma/                    geregistreerde ontwerpexports
  netlify/functions/
    cloudflare-connections.mjs
  tests/
    vijf *.test.mjs-bestanden
    preview-thread.mjs
    figma-assets.json, figma-screens.json
    figma-reference/
  README.md
  CODE-UITLEG.md
  HERSTRUCTURERING.md
  .gitignore, .git/, .idea/, .netlify/
```

## 4. Regelaantallen vóór en na

Inclusief comments en lege regels; een afsluitende newline telt niet als extra regel.

| Bron | Voor | Na |
| --- | ---: | ---: |
| `index.html` | 31 | 36 |
| `start.html` | 41 | 64 |
| `intro.html` | 55 | 93 |
| `topic.html` | 78 | 132 |
| `reveal.html` | 55 | 89 |
| `connection.html` | 75 | 116 |
| `route.html` | 43 | 70 |
| `artists.html` | 109 | 208 |
| `pair.html` | 65 | 103 |
| `explore.html` | 106 | 209 |
| **HTML totaal** | **658** | **1120** |
| `style.css` → `css/base.css` | 1023 | 699 |
| `thread-figma.css` → `css/pages.css` | 1628 | 1618 |
| **CSS totaal** | **2651** | **2317** |
| Website-JavaScript, inclusief verplaatste modules | 3418 | 3418 |
| Netlify-serverfunctie | 353 | 353 |

HTML heeft meer regels doordat elementen en lange attributen nu onder elkaar
staan. De structuur is wel kleiner: 51 → 41 divs, waarvan zeven echte
containerverwijderingen en drie semantische vervangingen. Het aantal
classvermeldingen in HTML daalt van 327 naar 291. CSS daalt met 334 regels;
het aantal declaraties daalt van 1379 naar 1195, ongeveer 13% minder.
Een lager regelaantal op zichzelf is geen bewijs van eenvoud.

## 5. Vijf concrete codevoorbeelden

Fragmenten tonen de betreffende wijziging; overige inhoud is weggelaten.

### A. Eén class voor de paginacontainer

Voor:

```html
<div class="page flow-page figma-page">
```

Na:

```html
<div class="site-page">
```

De drie namen beschreven steeds dezelfde container.

### B. Route zonder extra herstelwrapper

Voor:

```html
<div id="flow-content">
    <section class="route-content flow-route figma-route" data-figma-node="2328:6669">
        ...
    </section>
</div>
```

Na:

```html
<section id="flow-content" class="route-page" data-figma-node="2328:6669">
    ...
</section>
```

De sectie zelf kan getoond of verborgen worden. Het bestaande ID blijft werken.

### C. Bijschrift rechtstreeks in het onderwerp

Voor, binnen het onderwerp:

```html
<div class="subject-caption">
    <p id="from-category" class="subject-category"></p>
    <h2 class="subject-name">...</h2>
    <div id="from-credit"></div>
</div>
```

Na, op dezelfde plaats:

```html
<p id="from-category" class="subject-category"></p>
<h2 class="subject-name">...</h2>
<div id="from-credit"></div>
```

De onderwerpcontainer verzorgt nu zelf de tussenruimte en uitlijning.

### D. Kortere selector voor de titel van een kaart

Voor:

```css
.figma-page .flow-card .flow-card-title {
    margin: 5px 0 2px;
    font-size: 25px;
    line-height: 1.12;
}
```

Na:

```css
.flow-card .flow-card-title {
    margin: 5px 0 2px;
    font-size: 25px;
    line-height: 1.12;
}
```

De extra paginaclass was niet nodig om een kaarttitel te herkennen.

### E. Vaste Start-kleur direct kunnen aanpassen

Voor, in de secundaire Start-knop:

```css
border-color: var(--surface);
color: var(--surface);
```

Na, op dezelfde plek:

```css
border-color: #4200F6;
color: #4200F6;
```

Alleen dit vaste Start-onderdeel gebruikte `--surface`. De zes thematoewijzingen
voor die variabele waren niet nodig. Variabelen die wel meerdere onderdelen of
wisselende onderwerpen ondersteunen, zijn behouden.

## 6. Definitieve controles

| Controle | Uitkomst |
| --- | --- |
| Beginsuite | 88 geslaagd, 0 mislukt |
| Na verplaatsen bestanden | 88 geslaagd |
| Na vereenvoudigen HTML | 88 geslaagd |
| Na vereenvoudigen CSS en formattering | 88 geslaagd |
| Definitieve volledige suite | 89 geslaagd, 0 mislukt, 0 overgeslagen |
| JavaScript-syntax | Alle 25 bron-/test-/previewbestanden slagen voor `node --check` |
| Imports | Alle lokale imports bestaan; geen circulaire imports |
| HTML | Alle tien pagina's: sluitvolgorde, unieke IDs, alt-attributen en lokale links |
| CSS-assets | Alle lokale `url()`-paden relatief aan `css/` gecontroleerd |
| Ontwerpbestanden | Geregistreerde exports en alle 30 referentiebeelden behouden |
| Lokale HTTP-preview | 399 publieke bestanden geven 200 met exact de schijfinhoud |
| Afgeschermde/verplaatste paden | Zeven gecontroleerde paden geven 404, waaronder serverbron en `.env` |
| Oefenfunctie | POST geeft 200 met expliciet benoemde offline fixture |
| Echte serverfunctie zonder AI-aanroep | GET geeft 405; kapotte JSON met JSON-contenttype geeft 400 |
| JavaScript-inhoud | Alleen imports en classverwijzingen gewijzigd |

De bestaande inhoudelijke tests zijn behouden. Aanpassingen aan hun paden en
selectornamen volgen de nieuwe structuur. CSS in de nieuwe map wordt ook
geïnventariseerd; de controle op relatieve CSS-assets is uitgebreid. Er is één
test toegevoegd voor de volgorde en uniciteit van stylesheetkoppelingen.

## 7. Beperkingen en resterende verificatie

De codeherstructurering en handleiding zijn afgerond. Een volledige visuele
browservergelijking is **niet afgerond**. De browsertoegangshost was niet
beschikbaar. De poging via het bestaande Chrome-venster stopte op
`coordinate input geometry is unavailable`; eerdere acties werden ook door
de invoerbewaking onderbroken. Daardoor zijn geen betrouwbare screenshots
vóór/na of controles op 360px en 390px gemaakt. Pixelgelijkheid is niet bewezen.

De bestaande ontwerpwaarden zijn behouden, met aangepaste uitlijning waar een
container is verwijderd. Offline tests controleren gedrag en enkele
layoutvoorwaarden; ze vervangen geen echte visuele controle. Die blijft de
enige onafgeronde controle voor een volledig visueel akkoord.

Live Cloudflare, live Wikipedia/Wikimedia en een Netlify-deployment zijn niet
apart getest. Hun logica is behouden en offline getest; beschikbaarheid van
externe diensten is daarmee niet bewezen. De echte serverfunctie is wel lokaal
geladen met zijn nieuwe imports. Er zijn geen nieuwe dependencies of functies,
geen commits, pushes of deployments en geen wijzigingen aan `.netlify/`.

Opslagsleutels en opgeslagen threadstructuren blijven gelijk. Er is niets uit
browseropslag gewist. De handleiding legt uit waarom verschillende hosts en
poorten ieder hun eigen browseropslag hebben.
