# THREAD zelf aanpassen

THREAD bestaat uit gewone HTML, CSS en JavaScript. Er is geen framework of
buildstap. HTML bepaalt de onderdelen; CSS het uiterlijk; JavaScript het gedrag.
Een `.mjs`-bestand deelt JavaScript-functies via `import` en `export`.

## Definitieve indeling

De HTML-pagina's blijven in de hoofdmap. Alle stylesheets staan in `css/`,
alle website-JavaScript in `js/` en alle visuele bestanden in `assets/`.
Servercode staat in `netlify/functions/`; controles en de oefenserver in `tests/`.
Het volledige mappenoverzicht staat in [README.md](README.md#definitieve-structuur).

De oude namen `style.css` en `thread-figma.css` zijn vervangen door
`css/base.css` en `css/pages.css`. De losse `thread-*.mjs`-modules zijn
verplaatst naar `js/` en hebben geen `thread-` meer voor hun naam.
Gebruik de huidige namen uit de tabellen hieronder.

## Waar staat ieder bestand voor?

Alle pagina's staan in de hoofdmap:

| Pagina | Doel | Eigen script |
| --- | --- | --- |
| `index.html` | Home en een bestaande thread hervatten | `js/home.js` |
| `start.html` | Zoeken en Surprise Me | `js/start.js` |
| `intro.html` | Onderwerp introduceren | `js/intro.js` |
| `topic.html` | Quick Read met tekst, foto en bron | `js/topic.js` |
| `reveal.html` | Verbindingen opvragen en tonen | `js/reveal.js` |
| `connection.html` | Een verbinding uitleggen en verdergaan | `js/connection.js` |
| `route.html` | Opgeslagen stappen bekijken | `js/route.js` |
| `artists.html` | Oud artiestenkeuzescherm | `js/start.js` |
| `pair.html` | Oud tussenscherm met twee onderwerpen | `js/connection.js` |
| `explore.html` | Bewaard ontwerpscherm met categoriekaarten | Geen |

De oudere schermen blijven werken voor bestaande links en ontwerpvergelijking.
De gewone route is Home → Start → Intro → Quick Read → Verbindingen →
Uitleg → Intro van het volgende onderwerp.

| Gedeeld bestand | Doel |
| --- | --- |
| `css/base.css` | Basisregels, gedeelde onderdelen en het oudere Explore-scherm |
| `css/pages.css` | Huidige pagina's, categoriekleuren en mobiele maten |
| `js/helpers.mjs` | Elementen ophalen, veilige tekst invullen, titels en navigatie |
| `js/storage.mjs` | Browseropslag lezen en schrijven |
| `js/images.mjs` | Foto's, uitsnedes en bronvermeldingen tonen |
| `js/cards.mjs` | Verbindingskaarten maken |
| `js/ai.mjs` | De eigen server om verbindingen vragen en resultaten bewaren |
| `js/state.mjs` | Een thread maken, controleren en uitbreiden |
| `js/topics.mjs` | Namen en aliassen vergelijken; dubbelen voorkomen |
| `js/content.mjs` | Tekst en foto's kiezen en eerder opgehaalde gegevens hergebruiken |
| `js/wikipedia.mjs` | Wikipedia en Wikimedia opvragen en brongegevens controleren |
| `js/design.mjs` | Bestaande ontwerpteksten, afbeeldingen en precieze ontwerpmaten |
| `js/editorial.mjs` | Korte onderwerpzinnen en relatiezinnen controleren |
| `netlify/functions/cloudflare-connections.mjs` | Cloudflare veilig aanroepen op de server |

In `assets/` staan foto's, logo's, pijlen, texturen en het lettertype. SVG is een
tekening; PNG/JPG/WebP zijn afbeeldingen. `intro-manrope.ttf` is het lettertype;
`intro-manrope-OFL.txt` is de licentie. `assets/figma/` bevat geregistreerde
ontwerpexports. De namen zijn behouden vanwege verwijzingen en ontwerpregistratie.
Zoek een afbeeldingsnaam in je editor om te zien waar die wordt gebruikt.

| Controlebestand | Doel |
| --- | --- |
| `tests/cloudflare-connections.test.mjs` | Serverinvoer, veiligheid, limieten en providerfouten |
| `tests/project-structure.test.mjs` | Imports, paginamodules, CSS-koppelingen en ontwerpbestanden |
| `tests/thread-assets.test.mjs` | Afbeeldingen, lettertypen, HTML, links en relatieve CSS-paden |
| `tests/thread-content.test.mjs` | Wikipedia, foto's, licenties, caches en tekstverwerking |
| `tests/thread-flow.test.mjs` | Gebruikersreis, opslag, navigatie en foutafhandeling |
| `tests/preview-thread.mjs` | Lokale oefenserver |
| `tests/figma-assets.json` | Registratie en herkomst van de ontwerpexports |
| `tests/figma-screens.json` | Welke pagina bij ieder ontwerpvoorbeeld hoort |
| `tests/figma-reference/` | De 30 bewaarde ontwerpafbeeldingen |

`README.md` bevat de startinstructies. Dit bestand is de handleiding.
`HERSTRUCTURERING.md` bevat het eindverslag. `.gitignore` vertelt Git welke
lokale bestanden het moet overslaan. `.git/` bevat versiegeschiedenis en
`.idea/` editorinstellingen. `.netlify/` bevat de bestaande Netlify-koppeling
en gegenereerde bestanden. Pas die niet zelf aan: werk in `netlify/functions/`.

## Een bestaande pagina aanpassen

| Wat wil je aanpassen? | Waar begin je? |
| --- | --- |
| Vaste tekst, een link of knoplabel | De betreffende HTML-pagina |
| Kleur, afmeting of tussenruimte | De class in `css/base.css` of `css/pages.css` |
| Gedrag van een pagina | Het eigen paginascript uit de tabel hierboven |
| Vaste tekst of artwork voor bekende onderwerpen | `js/design.mjs` en het genoemde bestand in `assets/` |
| Openbare onderwerptekst of fotokeuze | `js/content.mjs` en `js/wikipedia.mjs` |
| Inhoud van de AI-aanvraag | `netlify/functions/cloudflare-connections.mjs` |

1. Open de HTML-pagina en verander vaste tekst tussen de tags. Bij
   `<a class="flow-button" href="start.html">Start Your Thread</a>` is de tekst
   het knoplabel en `href` de bestemming.
2. Verander bij afbeeldingen `src` en geef een passende beschrijving in `alt`.
   Versiering houdt `alt=""`. Zet eigen afbeeldingen in `assets/`.
3. Zoek de class in de CSS. `site-page` is de paginacontainer, `site-header` de
   kop, `back-button` de terugknop en `thread-links` de navigatie onderaan.
   `quick-read`, `connection-options`, `subject-pair` en `route-page` benoemen
   de bijbehorende onderdelen.
4. Verander bijvoorbeeld `color`, `background`, `font-size`, `padding` of `gap`.
   Iedere eigenschap staat op een eigen regel. Nederlandse comments verdelen
   `pages.css` per pagina of onderdeel.
5. Vernieuw de preview en voer de tests uit.

Een `class` koppelt opmaak aan een onderdeel. Een `id` is een unieke naam die
JavaScript kan gebruiken. Verander IDs alleen samen met hun verwijzingen.
Bewaar `data-thread-page`, formulierlabels, `hidden`, bronvermeldingen en
ARIA-attributen: ze ondersteunen gedrag en toegankelijkheid.

Lege elementen zoals `<p id="article-one"></p>` worden door JavaScript ingevuld.
Onderwerpteksten komen uit `js/design.mjs` of Wikipedia; verbindingsteksten komen
van Cloudflare. Een vaste tekst in zo'n leeg element wordt later overschreven.

De variabelen bovenaan `pages.css`, zoals `--accent` en `--intro-bg`, houden
categoriekleuren op verschillende schermen gelijk. Daarom blijven ze gedeeld.
`--u` schaalt het intro-ontwerp op smalle schermen. De precieze uitsnedematen
houden foto's en titelillustraties op hun bestaande plek.

De huidige pagina's laden eerst `css/base.css` en daarna `css/pages.css`.
De tweede stylesheet vult de basis aan met paginaopmaak. Behoud die volgorde.
De oudere `explore.html` gebruikt alleen `css/base.css`.

Handige zoekwoorden in `pages.css` zijn `.home-hero`, `.start-search`,
`.intro-layout`, `.quick-read`, `.connection-options`, `.connection-layout`
en `.route-page`. Voor een gedeelde knop zoek je `.flow-button`.
Controleer na een CSS-wijziging ook een smal scherm en de andere pagina's die
hetzelfde onderdeel gebruiken.

## Een nieuwe pagina toevoegen

Maak bijvoorbeeld `about.html` in de hoofdmap. Een informatiepagina heeft geen
JavaScript nodig:

```html
<!doctype html>
<html lang="nl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Over THREAD</title>
    <link rel="stylesheet" href="css/base.css">
    <link rel="stylesheet" href="css/pages.css">
</head>
<body class="site-body">
    <main class="site-page flow-section">
        <h1 class="flow-title">Over THREAD</h1>
        <p>Hier komt je eigen tekst.</p>
        <a class="flow-button" href="start.html">Begin een thread</a>
    </main>
</body>
</html>
```

Voeg op een bestaande pagina een link naar `about.html` toe. De preview herkent
nieuwe HTML-pagina's vanzelf. Voor eigen gedrag maak je `js/about.js` en zet je
`<script type="module" src="js/about.js"></script>` in de head. Er is geen
centrale router. Nieuwe stylesheets zet je in `css/`; de preview kan die laden.
De structuurtest verwacht de twee gedeelde stylesheets in bovenstaande volgorde.
Als je bewust een eigen stylesheet toevoegt, breid je die verwachting gericht uit.

De regels voor paden zijn:

- In HTML is een afbeelding bijvoorbeeld `src="assets/foto.png"`.
- In een stylesheet in `css/` is het `url("../assets/foto.png")`.
- Imports beginnen bij het JavaScript-bestand. Tussen bestanden in `js/`
  schrijf je bijvoorbeeld `import { readThread } from './storage.mjs';`.
- Een afbeeldingspad dat JavaScript aan `img.src` toewijst, begint bij de
  HTML-pagina. Daarom blijven de bestaande waarden `assets/...`, ook vanuit `js/`.

De preview serveert nieuwe HTML-pagina's in de hoofdmap, `.js`- en `.mjs`-bestanden
in `js/`, `.css`-bestanden in `css/` en bestanden in `assets/` automatisch.
Tests, serverbroncode en verborgen configuratie worden niet als publieke
websitebestanden aangeboden.

## Lokaal starten

Open een terminal in de THREAD-map. Gebruik Node.js 22 of nieuwer:

Open de pagina's via de onderstaande server, niet rechtstreeks als lokaal
HTML-bestand. Zo kunnen de JavaScript-modules correct worden geladen.

```sh
node tests/preview-thread.mjs --offline-fixtures
```

Open `http://127.0.0.1:5199`. De verbindingsresultaten zijn herkenbare oefengegevens.
Deze preview leest geen sleutels en belt Cloudflare niet aan. Onbekende onderwerpen
kunnen wel Wikipedia en Wikimedia opvragen. Zonder `--offline-fixtures` krijg je
alleen statische bestanden, geen AI-route. Stop met `Ctrl+C`.

Voor de echte serverfunctie gebruik je de bestaande Netlify CLI en projectkoppeling:

```sh
netlify dev --dir . --functions netlify/functions --port 8888 --no-open
```

Open `http://localhost:8888`. De CLI moet beschikbaar zijn en de beveiligde
omgeving moet `CLOUDFLARE_API_TOKEN` en `CLOUDFLARE_ACCOUNT_ID` aanbieden.
Zet deze waarden nooit in HTML, browser-JavaScript of Git.

## Automatische tests uitvoeren

```sh
node --test tests/*.test.mjs
```

Na deze herstructurering slagen 89 tests. Externe antwoorden worden nagebootst:
de tests verbruiken geen Cloudflare-quota. Ze controleren ook oude opgeslagen
threads, foutpaden en navigatie naar eerdere stappen. Eén testbestand uitvoeren
kan bijvoorbeeld met `node --test tests/thread-assets.test.mjs`.

## Hoe werkt Cloudflare?

1. `js/reveal.js` gebruikt `js/ai.mjs` wanneer de bezoeker verbindingen opvraagt.
2. De browser stuurt het onderwerp, eerder bezochte namen en eventueel beschikbare
   onderwerpcontext naar `/.netlify/functions/cloudflare-connections`.
3. Netlify voert `netlify/functions/cloudflare-connections.mjs` uit. Alleen deze
   serverfunctie leest de geheime Cloudflare-instellingen.
4. De functie controleert de aanvraag en vraagt het bestaande model
   `@cf/meta/llama-3.3-70b-instruct-fp8-fast` om verbindingen.
5. De server controleert het antwoord, verwijdert ongeldige of dubbele kandidaten
   en geeft maximaal drie verbindingen terug. Claims blijven ongeverifieerd:
   het model kan bronnen niet zelf bekijken.
6. De browser controleert opnieuw, bewaart de resultaten in de juiste stap en
   toont de kaarten. Vernieuwen en teruggaan hergebruiken opgeslagen resultaten.

Time-outs, aanvraaglimieten, veilige foutmeldingen en invoer- en uitvoercontroles
zijn behouden. Limieten in servergeheugen gelden per warme Netlify-instantie,
niet als één gezamenlijk quotum voor alle instanties.

Wikipedia staat los van deze AI-aanvraag. `js/wikipedia.mjs` haalt openbare tekst
en Wikimedia-gegevens op. `js/content.mjs` controleert en hergebruikt ze;
`js/images.mjs` toont foto's met bron en licentie. Bij ontbrekende of ongeschikte
foto's blijft het bestaande terugvalbeeld werken.

## Waar blijven bestaande threads?

De browser bewaart de thread onder dezelfde sleutel `threadState` in
`localStorage`. Ook `visitedTopics`, caches en wachttijdsleutels zijn behouden.
De herstructurering migreert of wist deze gegevens niet.

Browseropslag hoort bij protocol, host en poort. Poort 5199 heeft daarom andere
opslag dan poort 8888 of de live website. Een andere hostnaam of poort betekent
niet dat de oude thread is verwijderd. Gebruik dezelfde oorsprong om die terug
te zien. Een nieuwe thread starten vervangt, zoals voorheen, de thread daar.
