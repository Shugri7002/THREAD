# THREAD — begrijp je eigen project

## Huidige code na fase 2

Begin bij de HTML-pagina die je wilt aanpassen. De scriptregel in de head
verwijst rechtstreeks naar het bijbehorende JavaScript-bestand.
Er is geen centrale lijst waarin je een nieuwe pagina moet aanmelden.

| HTML | JavaScript | Belangrijkste taak |
| --- | --- | --- |
| index.html | js/home.js | Link naar je bestaande thread tonen |
| start.html en artists.html | js/start.js | Zoeken, Surprise Me en de oudere artiestenknoppen |
| intro.html | js/intro.js | Naam, afbeelding en introductie tonen |
| topic.html | js/topic.js | Quick Read en eerder gevonden verbindingen tonen |
| reveal.html | js/reveal.js | Ontdekknop, wachttijd en resultaten tonen |
| connection.html en pair.html | js/connection.js | Gekozen verbinding bekijken en verdergaan |
| route.html | js/route.js | Alle opgeslagen stappen tonen |
| explore.html | Geen | Bewaarde statische pagina |

### Gedeelde code

| Bestand | Wanneer kijk je hier? |
| --- | --- |
| js/helpers.mjs | HTML ophalen, veilige tekst tonen, titels, kleuren en staplinks |
| js/storage.mjs | Browseropslag lezen en schrijven, profielnamen en wachttijd bewaren |
| js/images.mjs | Afbeelding laden, uitsnede toepassen en bronvermelding tonen |
| js/cards.mjs | Eén verbindingskaart maken of de lijst met kaarten tonen |
| js/ai.mjs | AI-aanvraag starten, controleren, annuleren en opslaan |
| thread-state.mjs | De vorm en geldigheid van een thread en zijn stappen |
| thread-topics.mjs | Namen en alternatieve namen vergelijken; dubbelen herkennen |
| thread-content.mjs | Broninformatie en afbeeldingen hergebruiken, tekst voorbereiden |
| thread-wikipedia.mjs | Wikipedia en Wikimedia opvragen en bronnen controleren |
| thread-design.mjs | Bestaande ontwerpteksten, afbeeldingen en afmetingen opzoeken |
| thread-editorial.mjs | Zinnen en korte onderwerp- en relatiezinnen controleren |
| netlify/functions/cloudflare-connections.mjs | Geheime sleutel gebruiken en Cloudflare veilig aanroepen |

De browsercode in js/ vraagt de Netlify-functie aan. Alleen de serverfunctie
leest de geheime Cloudflare-instellingen. Verplaats die nooit naar een pagina.
Afbeeldingen en Wikipedia-tekst worden hergebruikt via de bestaande caches.
De persoonlijke thread blijft onder dezelfde sleutel threadState opgeslagen.

### Zelf een pagina toevoegen

Maak bijvoorbeeld about.html met een knop met id back-to-start.
Koppel alleen dit script in de head:

```html
<script type="module" src="js/about.js"></script>
```

Maak daarna js/about.js:

```javascript
import { getElement } from './helpers.mjs';

// Ga terug naar de startpagina
function openStartPage() {
  window.location.href = 'start.html';
}

const backButton = getElement('back-to-start');
backButton.onclick = openStartPage;
```

De lokale preview ondersteunt nieuwe HTML-pagina's in de projectmap en
JavaScript in js/ vanzelf. Je hoeft geen centrale router aan te passen.
Een pagina die een thread nodig heeft kan readThread en prepareThreadPage
gebruiken; gewone informatiepagina's hebben die functies niet nodig.

### Wat blijft technisch?

async/await wacht op bronnen. try/catch verwerkt fouten. AbortController stopt
te lange of verouderde aanvragen. Reguliere expressies controleren tekst en
URL's. De objectkopie met ... behoudt ook bestaande extra opgeslagen velden.
Deze onderdelen blijven staan om functionaliteit en veiligheid te behouden.

Testen: node --test tests/*.test.mjs. Lokaal oefenen:
node tests/preview-thread.mjs --offline-fixtures.

## Historische uitleg van vóór fase 2

Onderstaande uitleg en controleverslagen zijn bewaard als projectgeschiedenis.
Verwijzingen naar thread-flow.js horen bij de vroegere structuur. Gebruik voor
de huidige bestanden en functies het overzicht hierboven.


Deze gids hoort bij de code na de cleanup van 8 december 2026.
Je hoeft niet alles tegelijk te leren. Volg eerst één knop door de code.

## 1. Begin hier

Open `start.html`. Zoek `id="start-thread-form"`. Zoek daarna die naam in
`thread-flow.js`. Onderaan dat bestand wordt het formulier verbonden met
`startSearchThread`. Die roept `startTopic` aan. Daar begint een nieuwe route.

Lees vervolgens `newThread` in `thread-state.mjs` en `saveThread` in
`thread-flow.js`. Je hebt dan één volledige stap begrepen: invoer lezen,
gegevens maken, opslaan en naar de introductie gaan.

Handige leerroute:

1. `start.html`: wat staat op het scherm?
2. `style.css` en `thread-figma.css`: hoe ziet het eruit?
3. `startSearchThread` en `startTopic`: wat gebeurt er na de klik?
4. `thread-state.mjs`: hoe ziet een opgeslagen route eruit?
5. `renderIntro`, `renderRead`, `showResults`: hoe komen gegevens op de pagina?
6. `discoverConnections`: hoe vraagt de browser verbindingen aan?
7. De Netlify Function: hoe vraagt de server AI aan en controleert hij het antwoord?
8. `thread-content.mjs`: hoe komen tekst en geschikte foto's binnen?

## 2. Definitieve mappenstructuur

```text
THREAD/
  index.html                    Home
  start.html                    Zoeken en Surprise Me
  intro.html                    Introductie
  topic.html                    Quick Read
  reveal.html                   Nieuwe verbindingen
  connection.html               Uitleg van een verbinding
  route.html                    Opgeslagen route
  artists.html                  Bewaard ouder keuzescherm
  pair.html                     Bewaard ouder tussenscherm
  explore.html                  Bewaard ouder ontwerpscherm
  thread-flow.js                Gedrag van de pagina's
  thread-state.mjs               Route maken en controleren
  thread-topics.mjs              Namen vergelijken en dubbelen voorkomen
  thread-content.mjs             Wikipedia, foto's, uitsnede en cache
  thread-editorial.mjs           Korte redactionele zinnen
  thread-design.mjs              Bestaande Figma-inhoud en artworkgegevens
  style.css                     Basisopmaak en gedeelde onderdelen
  thread-figma.css               Figma-uiterlijk en mobiele varianten
  assets/
    figma/                      Originele geregistreerde Figma-exports
    ...                         Gebruikte foto's, pijlen, logo's, texturen
    intro-manrope.ttf           Lettertype
    intro-manrope-OFL.txt        Bijbehorende lettertypelicentie
  netlify/functions/
    cloudflare-connections.mjs Beveiligde AI-serverfunctie
  tests/
    cloudflare-connections.test.mjs
    project-structure.test.mjs
    thread-assets.test.mjs
    thread-content.test.mjs
    thread-flow.test.mjs
    preview-thread.mjs          Lokale oefenpreview
    figma-assets.json           Herkomst en bestanden van Figma-exports
    figma-screens.json          Lijst van 30 ontwerpvoorbeelden
    figma-reference/            De 30 voorbeeldafbeeldingen
  README.md                     Korte startinstructies
  CODE-UITLEG.md                 Deze uitleg en het cleanupverslag
  .gitignore                    Bestanden die buiten Git moeten blijven
  .git/                         Git-geschiedenis; niet aangepast
  .idea/                        Bestaande editorinstellingen; niet door cleanup bewerkt
  .netlify/                     Bestaande lokale Netlify-gegevens; niet aangepast
```

Een punt voor een mapnaam betekent hier meestal dat het een verborgen technische
map is. Begin voor het leren bij de gewone bestanden bovenaan.
Eventuele lokale omgevingsbestanden blijven behouden en staan buiten Git.

## 3. Wat doet ieder belangrijk bestand?

### De pagina's

HTML beschrijft de onderdelen van een pagina. De Engelse website blijft Engels;
deze uitleg en belangrijke opmerkingen in de code zijn Nederlands.

| Bestand | Wat zie je? | Samenwerking |
| --- | --- | --- |
| `index.html` | Home-artwork, Start en eventueel hervatten. | `renderPage` vult hervatten in. |
| `start.html` | Zoekveld en Surprise Me. | `setupStartPage` koppelt de knoppen. |
| `intro.html` | Naam, categorie, foto en ronde pijl. | `renderIntro` vult het onderwerp in. |
| `topic.html` | Quick Read, bron, foto en Discover connections. | `renderRead`, `hydrateTopic` en `showResults`. |
| `reveal.html` | Laden, foutmelding of maximaal drie verbindingen. | `discoverConnections` en `showResults`. |
| `connection.html` | Twee onderwerpen, uitleg en Continue Thread. | `renderSelection` en `continueSelected`. |
| `route.html` | Eerdere stappen, hervatten en opnieuw beginnen. | `renderRoute` maakt het overzicht. |
| `artists.html` | Oud artiestenkeuzescherm dat nog kan starten. | Gebruikt dezelfde startfuncties; Figma-referentie. |
| `pair.html` | Oud scherm met twee onderwerpen en een draad. | `renderSelection`; oude links en Figma-referenties blijven werken. |
| `explore.html` | Oud overzicht met categoriekaarten. | Statisch ontwerp; kaarten zijn uitgeschakeld. Start-link werkt wel. |

`data-thread-page` op de `body` vertelt JavaScript welk scherm open is.
Een `id` zoals `topic-input` geeft één onderdeel een herkenbare naam.
Een `class` zoals `flow-button` koppelt onderdelen aan CSS-opmaak.
Verander deze namen niet zomaar: HTML, CSS, JavaScript en tests kunnen ze gebruiken.

### De JavaScript-bestanden

| Bestand | Taak | Belangrijk om te weten |
| --- | --- | --- |
| `thread-flow.js` | Verbindt knoppen, pagina's, opslag en aanvragen. | Van gedeelde schermfuncties naar specifieke schermen; onderaan staan de event listeners. |
| `thread-state.mjs` | Maakt, controleert en vervolgt de route. | `null` bij resultaten betekent nog niet aangevraagd; `[]` betekent geen resultaten. |
| `thread-topics.mjs` | Vergelijkt onderwerpen ondanks hoofdletters, accenten en bekende aliassen. | Browser en server delen deze controles tegen dubbelen. |
| `thread-content.mjs` | Haalt feitelijke openbare informatie en foto's op. | Bewaart brongegevens, kiest uitsnede, controleert licenties en beperkt de cache. |
| `thread-editorial.mjs` | Controleert en kiest korte zinnen. | Houdt een zin over een onderwerp gescheiden van een zin over de relatie. |
| `thread-design.mjs` | Bewaart Figma-bestanden, afmetingen en bestaande redactionele tekst. | De grote lijst is ontwerpdata, geen vervanging van AI-resultaten. Zoekfuncties staan onderaan. |
| `netlify/functions/cloudflare-connections.mjs` | Vraagt Cloudflare AI aan namens de website. | Dit draait op de server, waar de API-sleutel blijft. |

`.mjs` is JavaScript dat functies en gegevens deelt via `import` en `export`.
`thread-flow.js` wordt in HTML ook als module geladen met `type="module"`.

### CSS, afbeeldingen en hulpmiddelen

`style.css` bevat lettertypen, gedeelde onderdelen, kaarten, knoppen en routeopmaak.
`thread-figma.css` wordt daarna geladen en geeft de actuele schermen hun
Figma-kleuren, maten, uitsnedes en mobiele aanpassingen. Een latere, specifiekere
CSS-regel kan een eerdere regel aanvullen of overschrijven. Niet alle regels die
op elkaar lijken zijn dus dubbel.

SVG-bestanden bevatten tekeninstructies voor bijvoorbeeld logo's, letters en pijlen.
PNG, JPG en WebP bevatten afbeeldingen. De SVG-punten bewaren het Figma-uiterlijk;
ze hoeven niet als gewone JavaScript te worden geleerd.
`intro-manrope-OFL.txt` is de licentie bij het lettertype en moet blijven staan.

| Hulpmiddel | Waarom behouden? |
| --- | --- |
| `tests/cloudflare-connections.test.mjs` | Controleert AI-formaat, invoer, veilige uitvoer, quota en time-outs zonder echte AI. |
| `tests/thread-flow.test.mjs` | Speelt de website na met eenvoudige testversies van browseronderdelen. Controleert klikken, opslag, navigatie en fouten. |
| `tests/thread-content.test.mjs` | Controleert bronnen, foto's, namen, tekst, uitsnedes en cache met testantwoorden. |
| `tests/thread-assets.test.mjs` | Controleert HTML, lokale links, bestanden, logo's en Figma-referenties. |
| `tests/project-structure.test.mjs` | Controleert imports, verwijderde experimentverwijzingen en geregistreerde Figma-assets. |
| `tests/preview-thread.mjs` | Toont de site lokaal. Met `--offline-fixtures` geeft hij herkenbare oefenverbindingen. |
| `tests/figma-assets.json` | Bewaart de herkomst van de originele exports; nuttig voor ontwerpcontrole. |
| `tests/figma-screens.json` | Koppelt ontwerpvoorbeelden aan pagina's en screenshots. |
| `tests/figma-reference/` | Ontwerpvergelijking; de website downloadt deze bestanden niet tijdens gebruik. |
| `.gitignore` | Houdt editor-, lokale Netlify- en omgevingsbestanden buiten Git. |

## 4. WAAR VIND IK WAT?

Zoek in je editor eerst het bestand en daarna de functie.

| Feature | File | Function | Explanation |
| --- | --- | --- | --- |
| Homepage hervatten | `thread-flow.js` | `renderPage` | Link naar het laatste onderwerp. |
| Thread history | `thread-flow.js` | `renderRoute` | Toont de opgeslagen stappen met nummers, namen en categoriekleuren. |
| Zoekformulier | `thread-flow.js` | `startSearchThread` | Leest de ingevulde naam. |
| Nieuwe route | `thread-flow.js` | `startTopic` | Maakt en bewaart de eerste stap en opent Intro. |
| Surprise Me | `thread-state.mjs` | `surpriseTopic` | Kiest een onderwerp en vermijdt de laatste verrassing. |
| Introductie | `thread-flow.js` | `renderIntro` | Vult foto, naam, kleuren en pijl in. |
| Quick Read | `thread-flow.js` | `renderRead`, `hydrateTopic` | Toont bestaande tekst of openbare broninformatie. |
| Wikipedia | `thread-content.mjs` | `getTopicProfile`, `lookup`, `choosePage` | Zoekt een passende pagina en controleert de identiteit. |
| Foto en licentie | `thread-content.mjs` | `resolveTopicImage`, `commonsImage` | Controleert foto, bron en licentie. |
| Portretuitsnede | `thread-content.mjs` | `imagePresentation` | Kiest bijsnijden of het hele werk tonen. |
| Fotocredit | `thread-flow.js` | `imageCredit` | Maakt een uitklapbare bronvermelding. |
| Foto laadt niet | `thread-flow.js` | `loadImage` | Laat het ontworpen vervangende beeld zien. |
| AI aanvragen | `thread-flow.js` | `discoverConnections` | Stuurt één aanvraag naar de eigen serverfunctie. |
| Cloudflare | `netlify/functions/cloudflare-connections.mjs` | `handler` | Controleert de aanvraag en vraagt het model aan. |
| Aanvragen beperken | Zelfde serverbestand | `throttle` | Remt te snel en te vaak aanvragen af. |
| AI-JSON uitlezen | Zelfde serverbestand | `parseModelOutput`, `readProviderJson` | Leest een volledig antwoord met groottebeperking. |
| Resultaten controleren | `thread-state.mjs` | `validResults`, `validConnection` | Accepteert alleen bruikbare gegevens. |
| Dubbelen en bezochte namen | `thread-topics.mjs` | `filterConnections`, `topicKey` | Vergelijkt namen en verwijdert herhalingen. |
| Verbindingkaarten | `thread-flow.js` | `showResults` | Maakt veilige pagina-elementen. |
| Uitleg verbinding | `thread-flow.js` | `renderSelection` | Toont de gekozen relatie. |
| Continue Thread | `thread-flow.js` | `continueSelected`, `continueWith` | Controleert de keuze en opent de volgende Intro. |
| Nieuwe stap | `thread-state.mjs` | `continueThread` | Voegt de gekozen verbinding aan de route toe. |
| Route opslaan | `thread-flow.js` | `saveThread` | Bewaart de route in localStorage. |
| Route teruglezen | `thread-state.mjs` | `loadState` | Controleert opgeslagen gegevens vóór gebruik. |
| Terug en staplinks | `thread-state.mjs` | `stepUrl`, `requestedStep` | Verbindt een URL aan de juiste thread en stap. |
| Korte onderwerpzin | `thread-content.mjs` | `topicOneLiner` | Kiest een bruikbare bestaande of meegeleverde zin. |
| Korte relatiezin | `thread-editorial.mjs` | `relationshipLine` | Vat de relatie samen. |
| Cache opruimen | `thread-content.mjs` | `saveCacheEntries` | Bewaart per cache maximaal 80 vermeldingen. |
| Figma-artwork | `thread-design.mjs` | `designArtwork`, `designLabel` | Vindt passend artwork bij onderwerp en categorie. |
| Mobiele opmaak | `thread-figma.css` | Geen functie; zoek `@media` | Past tekst en afbeeldingen aan smalle schermen aan. |

## 5. De volledige websiteflow

1. **Home:** Start opent `start.html`. Als een route is opgeslagen, kun je hervatten.
2. **Start:** typ een cultureel onderwerp en verzend het formulier. Een categorie is niet verplicht.
3. **Surprise Me:** kiest meteen een onderwerp uit de culturele lijst en begint ook een nieuwe route.
4. **Opslaan:** `startTopic` maakt een unieke thread-ID en de eerste stap. Pas na geslaagd opslaan gaat de browser verder.
5. **Introductie:** `intro.html` toont het onderwerp met passende kleuren en foto. De ronde pijl opent Quick Read.
6. **Quick Read:** `topic.html` toont bestaande redactionele tekst of een feitelijk Wikipedia-uittreksel. Bij een onbekend onderwerp kan er minder tekst zijn.
7. **Discover connections:** opent `reveal.html`. Een expliciete ontdekactie vraagt eenmaal AI aan.
8. **Resultaten:** de website toont nul tot drie geldige, nieuwe verbindingen. Er worden geen fictieve opvulkaarten toegevoegd.
9. **Explore op een kaart:** opent `connection.html` met de twee onderwerpen en de relatie-uitleg.
10. **Continue Thread:** controleert dat de keuze bij de opgeslagen stap hoort en nog niet bezocht is. Slaat een nieuwe stap op en opent de volgende Intro.
11. **View your thread:** `route.html` toont de geschiedenis. Een staplink opent een eerdere introductie; Resume gaat naar de laatste stap.
12. **Nieuwe start:** naar Start gaan wist de route niet direct. Pas een nieuwe zoekopdracht of verrassing vervangt hem.

Verversen leest de opgeslagen route terug. Browser Terug en de eigen terugpijlen
verwijzen naar een specifieke stap. Resultaten die al opgeslagen zijn worden
hergebruikt. Een oude link naar een inmiddels vervangen thread toont een herstelkeuze.
Verdergaan vanuit een oudere stap bewaart de route tot die plek en maakt daar een nieuwe tak.

## 6. De volledige AI-flow

| Onderdeel | Taak |
| --- | --- |
| JavaScript in de browser | Leest het onderwerp, toont laden en verstuurt de aanvraag. |
| Netlify | Serveert de website en draait de beveiligde serverfunctie. |
| Cloudflare Workers AI | Genereert mogelijke culturele relaties op basis van zijn kennis. |
| localStorage | Bewaart de geaccepteerde route en resultaten in deze browser. |

Van klik tot kaart:

1. `discoverConnections` controleert of er al een aanvraag loopt of een wachttijd geldt.
2. De browser toont de laadstatus en start een time-out van 25 seconden.
3. Hij stuurt een `POST` naar `/.netlify/functions/cloudflare-connections` met `topic`, `excludedTopics` en eventueel `topicContext`.
4. `handler` controleert methode, inhoudstype, JSON, lengte en toegestane velden. Ongeldige invoer stopt vóór een AI-aanroep.
5. De server leest `CLOUDFLARE_API_TOKEN` en `CLOUDFLARE_ACCOUNT_ID` uit zijn omgeving. De browser ontvangt deze waarden niet.
6. `throttle` controleert de aanvraaglimieten. De functie laat in dezelfde warme serverinstantie één aanvraag tegelijk toe.
7. De server vraagt het bestaande Cloudflare-model aan. `SYSTEM` beschrijft de opdracht; `OUTPUT_SCHEMA` beschrijft de gegevensvorm. De time-out is 20 seconden.
8. `readProviderJson` leest maximaal 32 KiB transportantwoord. `parseModelOutput` leest volledige JSON, eventueel uit een volledig codeblok. Kapotte JSON wordt niet gerepareerd.
9. De functie controleert verplichte velden, categorieën en veilige bronlinks. Dubbele en bezochte namen verdwijnen. Ongeldige optionele one-liners mogen een bruikbare verbinding niet blokkeren.
10. Het antwoord bevat maximaal drie verbindingen en `verified: false`. De server voorkomt dat zijn geheime instellingen via het antwoord terugkomen.
11. De browser controleert opnieuw met `validResults` en kijkt of de thread intussen niet is veranderd.
12. `saveThread` bewaart de resultaten. `showResults` maakt kaarten met gewone pagina-elementen en `textContent`.
13. Bij een fout verschijnt een begrijpelijke melding. Laden stopt en de knop komt beschikbaar zodra de wachttijd voorbij is.

Er is geen automatische reeks herhaalaanvragen. Refresh en Terug gebruiken
opgeslagen resultaten. AI wordt niet door lokale voorbeeldrelaties vervangen.
Alleen de expliciet gekozen oefenpreview gebruikt testgegevens.

Een JSON-schema controleert de vorm, niet de waarheid. Het model kan niet browsen
of bronclaims verifiëren. Een bronlink en een hoge `confidence` bewijzen dus niet
dat een relatie juist is. De website vermeldt dat de AI-inhoud ongecontroleerd is.

## 7. Opslag, foto's en bronnen

### localStorage

localStorage is een klein geheugen in de browser voor dit websiteadres. Het kan
alleen tekst bewaren. `JSON.stringify` maakt van gegevens tekst; `JSON.parse`
maakt er weer gegevens van.

De belangrijkste sleutel is `threadState`. Een stap ziet er bij de start zo uit:

```js
const firstStep = { topic: topic.trim(), category: null, via: null, results: null };
```

Dit is een echte regel uit `newThread`. `topic` is de naam, `category` kan nog
onbekend zijn, `via` vertelt later via welke verbinding je hier kwam en `results`
bevat later de AI-verbindingen.

| Sleutel | Bewaart |
| --- | --- |
| `threadState` | Volledige route, ID, stappen en resultaten. |
| `visitedTopics` | Aanvullende namenlijst; de volledige route blijft leidend. |
| `threadLastSurprise` | Laatst gekozen verrassing. |
| `threadNextRequestAt` | Tijdstip waarop opnieuw aanvragen mag. |
| `threadContent:v2:...` | Tijdelijk bewaarde openbare onderwerpinformatie. |
| `threadImage:v1:...` | Tijdelijk bewaarde foto met bron, licentie en uitsnede. |

Een oude `selectedConnection`-sleutel wordt bij opnieuw starten opgeruimd.
De caches bewaren antwoorden zeven dagen en begrenzen elke cache op 80 vermeldingen.
`saveCacheEntries` ruimt alleen de betreffende eigen cache op.
De route en andere browsergegevens worden niet gewist.
localStorage synchroniseert niet automatisch tussen apparaten. Geblokkeerde of
volle opslag kan opslaan verhinderen; daarvoor zijn foutmeldingen aanwezig.

### Tekst en foto's

Voor bekende Figma-onderwerpen gebruikt THREAD de bestaande passende inhoud.
Voor andere onderwerpen zoekt het openbare Wikipedia-informatie. Naam en
categorie moeten passen; een willekeurig eerste zoekresultaat wordt niet geaccepteerd.
Quick Read bewaart echte bronzinnen en toont een bronvermelding.

De fotovolgorde is: passende lokale foto, eerder bewaarde foto, passende openbare
Wikipedia/Wikimedia-foto, anders het ontworpen vervangende beeld.
Wikimedia-metadata bevat de maker en licentie. De code controleert bronhosts,
bestandstype en toegestane vrije licenties. Bij een laadfout komt de fallback terug.
Een bronvermelding wordt pas getoond als de foto daadwerkelijk geladen is.

`imagePresentation` laat werken meestal volledig zien met `contain`.
Portretten gebruiken meestal `cover` met een aandachtspunt bovenin.
`PORTRAIT_OVERRIDES` bewaart uitzonderingen zodat bekende gezichten niet verkeerd worden afgesneden.

## 8. JavaScript zonder moeilijke woorden

| Begrip | Betekenis | Voorbeeld in THREAD |
| --- | --- | --- |
| Variabele | Een naam voor een waarde. | `topic` bevat een onderwerpnaam. |
| `const` | Deze naam krijgt niet later een andere waarde. De inhoud van een object kan nog wel veranderen. | `const steps = latest.steps.slice();` |
| `let` | De waarde kan later veranderen. | `let busy = false;` |
| Functie | Benoemde stappen voor één taak. | `startSearchThread` leest het zoekveld. |
| Object | Gegevens met veldnamen. | Een verbinding heeft `topicName`, `category` en `explanation`. |
| Array | Een lijst. | `steps` is de lijst met routestappen. |
| `if` | Voer iets alleen uit als een voorwaarde klopt. | `if (!image) return null;` |
| `return` | Geeft het resultaat terug en stopt deze functie. | `return task;` |
| `for` | Herhaalt stappen voor onderdelen van een lijst. | Iedere verbinding wordt één kaart. |
| Event listener | Wacht op bijvoorbeeld klikken of verzenden. | Het formulier luistert naar `submit`. |
| `import` / `export` | Gebruik een functie uit een ander bestand. | Browser en server delen `filterConnections`. |
| `async` / `await` | Wacht op een antwoord zonder het hele scherm vast te zetten. | `await fetch(...)`. |
| Promise | Een antwoord dat later beschikbaar komt. | Een lopende Wikipedia-aanvraag kan worden gedeeld. |
| `try` / `catch` / `finally` | Probeer iets, handel een fout af en ruim altijd op. | Een time-out wordt altijd gestopt. |
| API / `fetch` | Een afgesproken manier om een dienst om gegevens te vragen. | De browser vraagt de Netlify Function aan. |
| JSON | Een tekstvorm voor gegevens. | Aanvraag, antwoord en opgeslagen route. |
| DOM / `textContent` | Paginaonderdelen en hun tekst. | AI-tekst wordt als tekst getoond. |
| Cache | Tijdelijk bewaard antwoord. | Een foto hoeft niet op ieder scherm opnieuw gezocht te worden. |
| Alias | Andere naam voor hetzelfde onderwerp. | Frank Ocean en Christopher Breaux. |
| `?.` | Lees een veld alleen als het vorige onderdeel bestaat. | `profile?.title`. |
| `...` | Neem onderdelen over in een nieuwe lijst of nieuw object. | `{ ...image, framing }`. |
| Map / Set | Bewaren waarden per sleutel / bewaren unieke waarden. | Lopende aanvragen / unieke aliassen. |

### Echte voorbeelden uit de definitieve code

In `thread-flow.js` wordt het formulier zo verwerkt:

```js
function startSearchThread(event) {
  // Zoeken begint meteen met de ingevoerde naam, zonder categorie te kiezen.
  event.preventDefault();
  startTopic(getElement('topic-input').value.trim());
}
```

`preventDefault` voorkomt een standaard formulierverversing. `trim` verwijdert
spaties aan begin en einde. `startTopic` doet de volgende stap.

In `thread-content.mjs` is de fotokeuze expliciet:

```js
function framedImage(topic, category, image, options = {}) {
  if (!image) return null;
  const framing = imagePresentation(topic, category, { ...options, image });
  return { ...image, framing };
}
```

Zonder foto geeft de functie `null` terug. Anders berekent ze de uitsnede en
geeft ze een nieuw object met de bestaande fotogegevens en die uitsnede terug.

In de serverfunctie worden optionele zinnen duidelijk toegevoegd:

```js
const oneLiner = editorialLine(item.oneLiner);
const topicLine = editorialLine(item.topicOneLiner);
if (oneLiner) connection.oneLiner = oneLiner;
if (topicLine) connection.topicOneLiner = topicLine;
connections.push(connection);
```

Eerst controleren, daarna alleen geldige extra tekst toevoegen, daarna de
verbinding in de resultatenlijst zetten. Hiervoor wordt geen extra AI aangevraagd.

## 9. Waarom sommige code ingewikkelder blijft

| Code | Waarom nodig? |
| --- | --- |
| `loadState`, `validStep`, `validResults` | Opgeslagen tekst kan oud, kapot of aangepast zijn. De route moet bruikbaar blijven. |
| Servervalidatie en antwoordcontrole | Een API- of AI-antwoord is niet automatisch betrouwbaar. Browsercontrole alleen beschermt de server niet. |
| `throttle`, time-outs en busy-status | Beschermen tegen dubbele aanvragen, vastlopen en onnodig quotaverbruik. |
| `renderVersion`, thread-ID en opnieuw lezen van opslag | Een laat antwoord mag een nieuw onderwerp of een andere tab niet overschrijven. |
| `pending` in `thread-content.mjs` | Meerdere schermonderdelen kunnen dezelfde informatie nodig hebben. Ze delen één aanvraag. |
| Reguliere expressies in naam- en tekstcontrole | Herkennen accenten, leestekens, onveilige tekens en zinsgrenzen. Initialen zoals K. moeten intact blijven. |
| `readProviderJson` met een reader | Begrenzing tijdens het lezen voorkomt dat een veel te groot antwoord al volledig wordt ingeladen. |
| Foto- en licentiecontrole | Een foto moet bij het onderwerp passen en een bruikbare bron en licentie hebben. |
| Figma-afmetingen en artworkdata | Bewaren het bestaande ontwerp. Ze beschrijven het uiterlijk. |

De serverlimieten leven in het geheugen van één warme Netlify-instantie.
Ze worden niet automatisch gedeeld tussen alle instanties en kunnen bij een
herstart verdwijnen. Ze zijn een nuttige rem, geen waterdichte garantie tegen al het quotaverbruik.

## 10. Presentatie van vijf minuten

**0:00–0:40 — Het idee**

“THREAD helpt je cultuur ontdekken via verbindingen. Je begint bij iets wat je
kent en ontdekt een volgend onderwerp. De gevolgde route vormt jouw thread.”
Laat Home en Start zien.

**0:40–1:25 — De eerste stap**

Zoek Frank Ocean. Laat Intro en Quick Read zien.
“HTML beschrijft wat op het scherm staat. CSS bewaart mijn Figma-ontwerp.
JavaScript reageert op de knoppen. Bij bekende onderwerpen gebruik ik bestaande
inhoud; andere onderwerpen kunnen informatie van Wikipedia krijgen.”

**1:25–2:20 — De verbindingen**

Laat Discover connections en een uitlegscherm zien.
“De browser vraagt mijn Netlify Function om verbindingen. Die vraagt Cloudflare
AI aan. De geheime sleutel blijft op de server. Het antwoord wordt gecontroleerd;
dubbelen en bezochte onderwerpen worden eruit gehaald. AI kan fouten maken.”
Gebruik de oefenpreview als je geen echte AI-aanvraag wilt doen en benoem dat de resultaten testvoorbeelden zijn.

**2:20–3:00 — Verdergaan en onthouden**

Klik Continue Thread en open de route.
“De route bestaat uit een lijst met stappen. localStorage onthoudt die in deze
browser. Daardoor blijven de stappen na verversen beschikbaar.”

**3:00–4:15 — Laat de code zien**

Open `startSearchThread`, `newThread`, `discoverConnections` en
`filterConnections`. Leg per functie de ene taak uit. Gebruik WAAR VIND IK WAT?
om snel te navigeren.

**4:15–5:00 — Betrouwbaarheid en eigen leerproces**

“Ik test ook lege antwoorden, kapotte opslag, dubbele namen en te late aanvragen.
De offline tests gebruiken testantwoorden en verbruiken geen AI-quota.
De veiligheidscontroles zijn langer omdat externe gegevens fout kunnen zijn.”
Vertel eerlijk welke delen je begrijpt en waar je hulp of AI voor hebt gebruikt.

## 11. Twintig mogelijke docentvragen

1. **Wat doet THREAD?** Het laat je culturele onderwerpen ontdekken via relaties en bewaart jouw gevolgde route.
2. **Waarom gewone HTML, CSS en JavaScript?** Deze website heeft daarmee alles wat nodig is. Er is geen framework of buildstap nodig.
3. **Waar begint de code na zoeken?** Bij `startSearchThread` in `thread-flow.js`, daarna `startTopic` en `newThread`.
4. **Hoe weet JavaScript welke pagina open is?** Via `data-thread-page` op de HTML-body.
5. **Wat is een functie?** Een benoemd stukje code met een taak, bijvoorbeeld een nieuwe route starten.
6. **Wat is een array?** Een lijst. `steps` bewaart de stappen van de route in volgorde.
7. **Wat is een object?** Een groep gegevens met namen, bijvoorbeeld een onderwerp met een naam en categorie.
8. **Wat is het verschil tussen `const` en `let`?** Een `const`-naam krijgt niet later een andere waarde; een `let`-naam mag wel veranderen.
9. **Waarom meerdere JavaScript-bestanden?** Omdat routegegevens, broninformatie, ontwerpdata en schermgedrag verschillende taken hebben.
10. **Wat doet Netlify?** Het toont de statische websitebestanden en voert de beveiligde AI-serverfunctie uit.
11. **Wat doet Cloudflare?** Workers AI genereert mogelijke culturele verbindingen. Het host in deze opzet niet de hele website.
12. **Waar staat de geheime sleutel?** In de serveromgeving, niet in de HTML, browsercode of localStorage.
13. **Wat betekent `await`?** De functie wacht op een antwoord voordat ze verdergaat. De browser kan ondertussen de laadstatus tonen.
14. **Waarom JSON?** Daarmee kunnen objecten als tekst worden verzonden en opgeslagen. Aan beide kanten worden ze gecontroleerd.
15. **Hoe onthoudt de website mijn route?** `saveThread` bewaart `threadState` in localStorage; `loadState` leest en controleert het.
16. **Hoe voorkom je herhaalde onderwerpen?** `topicKey` vergelijkt namen en bekende aliassen. `filterConnections` verwijdert bezochte en dubbele namen.
17. **Waar komen foto's vandaan?** Eerst uit passende lokale ontwerpbestanden, anders uit gecontroleerde openbare Wikimedia-brongegevens met credits.
18. **Kun je alle AI-inhoud vertrouwen?** Nee. De code controleert de gegevensvorm en veilige weergave, maar bewijst de culturele feiten niet.
19. **Wat gebeurt er als iets mislukt?** De website stopt laden, toont een foutmelding en bewaart waar mogelijk de bestaande route. Bij een mislukte foto komt de fallback terug.
20. **Hoe is dit getest?** Met 86 offline tests, 16 syntaxchecks, import-/HTML-/assetcontroles en een eerdere lokale HTTP-controle. De homepage is in Chrome geopend; de volledige browserflow en mobiele visuele controle zijn niet afgerond.

## 12. Zelf starten en testen

Gebruik Node.js 22 of nieuwer in deze projectmap.

```sh
node tests/preview-thread.mjs --offline-fixtures
```

Open `http://127.0.0.1:5199`. De voorbeeldverbindingen zijn uitdrukkelijk testdata.
Er worden geen sleutels ingelezen of AI-aanvragen gedaan. Wikipedia en Wikimedia
kunnen voor onbekende onderwerpen wel worden benaderd. Stop met `Ctrl+C`.

De echte bestaande Netlify-integratie lokaal openen, als de CLI aanwezig is:

```sh
netlify dev --dir . --functions netlify/functions --port 8888 --no-open
```

Open `http://localhost:8888`. De CLI gebruikt de bestaande koppeling en beveiligde
serverinstellingen. Er is geen nieuw configuratiebestand of betaalde dienst toegevoegd.

Alle offline tests:

```sh
node --test tests/*.test.mjs
```

Alle JavaScript-syntax controleren in PowerShell:

```powershell
$files = rg --files -g '*.js' -g '*.mjs' -g '!.*'
foreach ($file in $files) {
    node --check $file
    if ($LASTEXITCODE -ne 0) { throw "Syntaxfout in $file" }
}
```

Doorloop voor een eigen browsercontrole Home → Start → Intro → Quick Read →
Connections → uitleg → Continue → route. Ververs tussendoor, ga terug en kies
een eerdere stap. Controleer op 360px, 390px en desktop ook lange namen,
foto-uitsnedes, credits, foutmeldingen en lege resultaten.

## 13. Cleanupverslag van 8 december 2026

### Beginsituatie en bescherming

Vóór wijzigingen zijn de Git-status en een inventaris met pad, grootte en SHA-256
van 1434 bestanden buiten `.git/` vastgelegd, inclusief verborgen lokale hulpmappen.
De inventaris staat lokaal in de tijdelijke Windows-map als
`thread-cleanup-baseline-20261208.json`; hij is geen extra websitebestand.
Git gaf een eigenaarschapswaarschuwing. Alleen de leesopdrachten kregen een
eenmalige `safe.directory`-optie; de globale Git-configuratie is niet gewijzigd.

Er waren al wijzigingen in `.gitignore`, `connection.html`, `index.html`,
`reveal.html` en `style.css`, plus een verwijderde `script.js`.
README, overige HTML-pagina's, assets, modules, Netlify en tests waren al
ongetrackt. Dit is niet teruggezet. De verwijderde `script.js` is dus geen nieuwe
verwijdering van deze cleanup.

Geen Git-geschiedenis, lokale configuratie of omgevingsvariabele is verwijderd.
Er is niet gecommit, gepusht of gedeployd. Er zijn geen echte Cloudflare-aanvragen gedaan.

De eindvergelijking zag ook een wijziging in `.idea/workspace.xml` tijdens de
sessie. Deze cleanup heeft dat bestand niet bewerkt of teruggezet; de wijziging
van de geopende editor is behouden. Alle overige bestaande bestanden buiten de
hieronder genoemde cleanupbestanden hadden bij die vergelijking dezelfde hash.

### Exact verwijderde bestanden

Deze bestanden stonden niet in actieve imports, links, CSS, JavaScript-data,
tests of Figma-exportregistraties. Ook verwijzingen in andere SVG-bestanden
zijn nagegaan. Geregistreerde Figma-assets bleven staan.
De verwijderde bestanden zijn voor lokale herstelbaarheid gekopieerd naar de
tijdelijke map `thread-cleanup-removed-20261208` buiten het project.

| Bestand onder `assets/` | Reden |
| --- | --- |
| `boys-dont-cry-magazine.webp` | Ongebruikte oudere tijdschriftafbeelding; het gebruikte ontwerp heeft eigen bronbestanden. |
| `connection-frank-title.svg` | Oude titel-export zonder verwijzing. |
| `connection-heading.svg` | Oude heading; de actuele pagina gebruikt de geregistreerde Figma-heading. |
| `connection-wolfgang-title.svg` | Oude titel-export zonder verwijzing. |
| `frank-ocean-title.svg` | Oude titel-export zonder verwijzing. |
| `intro-step-one.svg` | Oude voortgangsafbeelding zonder verwijzing. |
| `quick-back.svg` | Oude terugpijl zonder verwijzing. |
| `quick-baldwin-title.svg` | Oude titel-export zonder verwijzing. |
| `quick-boys-title.svg` | Oude titel-export zonder verwijzing. |
| `quick-frank-title.svg` | Oude titel-export zonder verwijzing. |
| `quick-next-title.svg` | Oude heading zonder verwijzing. |
| `quick-wolfgang-title.svg` | Oude titel-export zonder verwijzing. |
| `reveal-frank-title.svg` | Oude titel-export zonder verwijzing. |
| `reveal-frank.png` | Ongebruikte oudere foto; de huidige gedeelde fotokeuze gebruikt andere bestanden. |
| `reveal-question.svg` | Oude vraag-export zonder verwijzing. |
| `reveal-wolfgang-title.svg` | Oude titel-export zonder verwijzing. |
| `route-frank-title.svg` | Oude routetitel; de route gebruikt `assets/figma/route-title-*.svg`. |
| `route-heading.svg` | Oude routeheading; de route gebruikt tekst in de huidige HTML. |
| `route-wolfgang-title.svg` | Oude routetitel zonder verwijzing. |

Gemini- en Cloudflare-proefpagina's, diagnosehulpen en experimentele documentatie
die in de vorige README werden genoemd, waren bij aanvang al afwezig.
Ze worden daarom niet als nieuwe verwijderingen gepresenteerd.

### Exact aangepaste bestanden

| Bestand | Verbetering |
| --- | --- |
| `thread-content.mjs` | Benoemde portretvoorwaarden, expliciete foto-return, one-liners eenmaal controleren, één eenvoudige cache-opruimfunctie en `async/await` voor bron ophalen en opslaan. |
| `thread-flow.js` | Knop eenmaal opzoeken, selectie-index expliciet controleren, Continue met `try/finally`, alleen de betreffende stap vervangen en ongebruikte hoogteberekening verwijderd. |
| `thread-state.mjs` | Categorie, vertrouwen en ongecontroleerde status ieder in een afzonderlijke leesbare controle. |
| `thread-design.mjs` | Naam eenmaal normaliseren bij zoeken, eenvoudige lus voor verwante werken en artiesten, ongebruikte `readHeight`-velden verwijderd. |
| `netlify/functions/cloudflare-connections.mjs` | Duidelijke lus in plaats van compacte objectopbouw; optionele zinnen eenmaal controleren en daarna toevoegen. |
| `style.css` | 79 bevestigde ongebruikte selectorvermeldingen verwijderd uit oude schermopmaak; gebruikte gedeelde selectors behouden. |
| `thread-figma.css` | Zeven ongebruikte home-overlayselectors verwijderd en drie herhaalde selectorblokken samengevoegd met dezelfde uiteindelijke waarden. |
| `tests/thread-content.test.mjs` | Eén regressietest toegevoegd voor gedeelde aanvragen, beide cachelimieten en behoud van route/andere opslag. |
| `README.md` | Kortere startinstructies en actuele controle-uitkomsten; oude cleanupclaims vervangen. |
| `CODE-UITLEG.md` | Ontbrak bij aanvang en is volledig aangemaakt. |

Het tijdelijke auditscript is na gebruik verwijderd. Er is geen extra
buildsysteem, bibliotheek of architectuurlaag toegevoegd.

### Bewust behouden na controle

Alle tien HTML-pagina's zijn gecontroleerd. De actieve HTML was al geldig voor
de uitgevoerde structuurcontroles en vereiste geen veilige functionele correctie.
De bestaande compacte structuur is behouden om het uiterlijk niet te riskeren.
`thread-topics.mjs` en `thread-editorial.mjs` waren al klein en duidelijk genoeg:
hun naam-, alias- en zinscontroles blijven ongewijzigd.

`artists.html` en `pair.html` werken nog en horen bij de geregistreerde
Figma-voorbeelden. `explore.html` bewaart een ouder ontwerp met geldige navigatie.
Ze zijn geen onderdeel van de normale nieuwe route, maar verwijderen zou
ontwerpvergelijking of bestaande links breken.

Geregistreerde exports in `assets/figma/`, de 30 referentiebeelden en de
ontwerpgegevens blijven behouden. Sommige assets lijken op elkaar of zijn
alleen een ontwerpbron. Ze zijn niet op basis van gelijkenis verwijderd:
afmetingen, lettervormen of geregistreerde herkomst kunnen verschillen.
De lettertypelicentie blijft ook behouden, hoewel de browser die tekst niet laadt.

De vijf offline testbestanden en de enige previewserver blijven nodig.
Netlify-code, relatieve imports buiten de functiemap en bestaande lokale
deploykoppeling blijven intact. Er is geen nieuwe deploy uitgevoerd om dit te bewijzen.

### Wat is daadwerkelijk getest?

| Controle | Resultaat en grens |
| --- | --- |
| Beginsuite | 84 van 84 offline tests geslaagd vóór de wijzigingen. |
| Definitieve volledige suite | 85 van 85 offline tests geslaagd, inclusief de nieuwe cacheregressietest. |
| JavaScript-syntax | Alle 13 overgebleven `.js`/`.mjs`-bestanden gecontroleerd met `node --check`. |
| Imports en projectstructuur | Lokale imports bestaan en verwijderde experimentscripts komen niet terug. |
| HTML | Alle tien pagina's gecontroleerd op sluitvolgorde, dubbele ID's, lokale links en alt-attributen bij gevonden afbeeldingen. Geen volledige externe HTML-validator. |
| Assets | Bestaan en inhoud van lokale afbeeldingen/lettertypen gecontroleerd; 386 statische assetverwijzingen aanvullend nagelopen. |
| Figma | Alle geregistreerde exports en 30 referentiebeelden bestaan. Dat bewijst geen pixelgelijke weergave. |
| Lokaal HTTP | Alle 387 publieke bestanden geven HTTP 200 en exact dezelfde inhoud als op schijf. |
| Niet-publieke/verwijderde paden | Vier previewcontroles geven 404, waaronder `.env`, Git-configpad, serverbroncode en een verwijderde foto. |
| Previewverbindingen | POST naar de lokale oefenroute geeft expliciete testgegevens, zonder Cloudflare. |
| Echte serverfunctie lokaal | Rechtstreeks aangeroepen: GET geeft 405; kapotte JSON via POST geeft 400. Beide stoppen vóór AI. |
| Volledige gebruikersreis | Offline nagebootst: zoeken, zes categorieën, Surprise Me, Intro, Quick Read, verbindingen, uitleg, Continue, eerdere stappen, refresh, terug, hervatten en opnieuw starten. |
| Veiligheid en fouten | Tests voor onveilige tekst/links, ongeldige opslag/JSON, dubbelen, aliassen, te late antwoorden, time-outs, volle/geblokkeerde opslag, quota en gelijktijdige aanvragen. |
| Chrome | Lokale homepage geopend; Home, Start-link en opgeslagen hervatlink zichtbaar in de toegankelijkheidsweergave. |
| Volledige echte browserflow | Niet afgerond. De browsertoegangshost was niet beschikbaar; de native poging liep daarna vast op een geminimaliseerd venster. |
| 360px en 390px | Geen afgeronde visuele browsercontrole. Offline tests controleren wel smalle-layoutregels en gedeelde uitsnedelogica. |
| Live Wikipedia/Wikimedia | Geen aparte live netwerkcontrole; tests gebruiken bronfixtures. Werkelijke beschikbaarheid kan variëren. |
| Live Cloudflare en Netlify-deploy | Niet uitgevoerd. Geen AI-quota verbruikt en niets gepubliceerd. |

De tests ondersteunen het behoud van gedrag. De ontbrekende mobiele
browsercontrole betekent dat het visuele resultaat niet volledig is bewezen.
Begin voor je presentatie bij Start, volg één route en gebruik de zoektafel
hierboven om de betrokken code terug te vinden.

## 14. Aanvullende controle van alle HTML-pagina's

Na het bovenstaande cleanupverslag zijn alle tien HTML-bestanden afzonderlijk
opnieuw gecontroleerd. Daarbij zijn zes bestanden veilig bijgewerkt:

- `index.html`: de vaste hervatlink verwijst nu naar Intro, zoals de JavaScript-navigatie.
- `connection.html`: de vaste teruglink verwijst naar de verbindingen; het toegankelijke label beschrijft die bestemming.
- `artists.html`: het teruglabel noemt Start in plaats van de oude categoriekeuze.
- `intro.html`: de benoemde voortgangsgroep heeft een passende toegankelijkheidsrol.
- `topic.html`: de inhoudsopties en opgeslagen resultaten hebben passende toegankelijkheidsrollen.
- `reveal.html`: de benoemde resultatenregio heeft een passende toegankelijkheidsrol.

`start.html`, `route.html`, `pair.html` en `explore.html` vereisten bij deze
controle geen wijziging. Alle bestaande elementen, zichtbare tekst, IDs, classes
en data-attributen zijn behouden. De controles op structuur, dubbele attributen,
formulierlabels, ARIA-verwijzingen, afbeeldingen en lokale bestanden slagen voor
alle tien pagina's. Ook de 85 offline tests slagen. Er is bij deze aanvullende
controle geen echte browserlayout- of schermlezertest uitgevoerd.

## 15. Aanvullende controle van alle CSS-bestanden

Er zijn twee CSS-bestanden: `style.css` en `thread-figma.css`. Beide zijn volledig
vergeleken met alle HTML-pagina's en de classes die JavaScript aanmaakt.

Uit `style.css` zijn 32 ongebruikte selectorvermeldingen verwijderd; uit
`thread-figma.css` twee. Ze hoorden bij de oude classes `logo`, `title`, `route`,
`intro`, `placeholder`, `books-card`, `photo-card`, `card-copy`, `card-arrow`,
`connection-content`, `connection-story`, `route-body`, `intro-body`,
`intro-content`, `intro-card` en `flow-label`.

Let op het verschil: `id="intro-card"` bestaat nog, maar `class="intro-card"`
wordt niet gebruikt. De huidige kaart gebruikt `class="figma-intro-card"`.
Ook dynamisch samengestelde routekleuren zijn behouden.

De overgebleven selectors hebben exact dezelfde declaraties en volgorde als
vóór deze controle. Mediaqueries, gebruikte afbeeldingspaden en lettertypen zijn
behouden. De twee lettertypedeclaraties hebben verschillende gewichtsbereiken
voor de basis en Figma-opmaak; ze zijn daarom niet samengevoegd.
CSS-blokken, haakjes en alle 26 resterende lokale `url()`-verwijzingen zijn
gecontroleerd. Alle 85 offline tests slagen. Er is geen nieuwe visuele
browsercontrole op 360px of 390px uitgevoerd.

## 16. Aanvullende controle van alle JavaScript-bestanden

Alle 16 `.js`- en `.mjs`-bestanden zijn gecontroleerd. Daarvan zijn 13 bestanden
eigen websitecode, tests of de previewserver. Drie bestanden in
`.netlify/functions-serve/` zijn door Netlify gegenereerd.

| Bestand | Uitkomst |
| --- | --- |
| `thread-flow.js` | Routeweergave staat nu in `renderRoute`, zodat `renderPage` korter blijft. De categoriekleuren worden eenmaal per routeweergave gemaakt. Het eventueel ophalen van een profiel bij Continue gebruikt een duidelijk `if`-blok. |
| `thread-content.mjs` | `categoryFromText` vervangt twee herhaalde zoeklussen. De korte bronbeschrijving behoudt voorrang boven het artikel. Cache-uitlezen en de alinea-opbouw hebben duidelijkere blokken. |
| `thread-design.mjs` | Zeven ongebruikte `introImage`-velden en het ongebruikte `shared`-object zijn verwijderd. Labelzoeken gebruikt een eenvoudige lus. De echte artworkbestanden en ontwerpregistraties zijn behouden. |
| `netlify/functions/cloudflare-connections.mjs` | De verplichte tekstvelden worden in afzonderlijke stappen op type, lengte en ongewenste tekens gecontroleerd. Alle bestaande veiligheidscontroles en aanvraaglimieten blijven werken. |
| `thread-state.mjs` | Gecontroleerd en behouden; route- en opslagvalidatie blijven nodig. |
| `thread-topics.mjs` | Gecontroleerd en behouden; gedeelde naam- en aliascontrole blijft nodig. |
| `thread-editorial.mjs` | Gecontroleerd en behouden; zinsgrenzen, initialen en ontkenningen blijven beschermd. |
| `tests/thread-content.test.mjs` | Twee imports uit dezelfde module samengevoegd. Alle inhoudelijke tests behouden. |
| `tests/thread-flow.test.mjs` | Gecontroleerd en behouden; test de gebruikersreis en foutafhandeling. |
| `tests/cloudflare-connections.test.mjs` | Gecontroleerd en behouden; alle netwerkaanvragen worden onderschept. |
| `tests/thread-assets.test.mjs` | Gecontroleerd en behouden; controleert bestanden, HTML en Figma-referenties. |
| `tests/project-structure.test.mjs` | Gecontroleerd en behouden; controleert imports en projectstructuur. |
| `tests/preview-thread.mjs` | Gecontroleerd en behouden; enige lokale previewserver met expliciete oefenfixtures. |
| `.netlify/functions-serve/cloudflare-connections/cloudflare-connections.js` | Gegenereerde wrapper gecontroleerd; niet handmatig gewijzigd. |
| `.netlify/functions-serve/cloudflare-connections/netlify/functions/cloudflare-connections.js` | Gegenereerde lokale functiebuild gecontroleerd; niet handmatig gewijzigd. Deze oudere kopie vervangt de huidige broncode niet. |
| `.netlify/functions-serve/cloudflare-connections/___netlify-telemetry.mjs` | Gegenereerde Netlify-hulpcode gecontroleerd; niet handmatig gewijzigd. |

De kleine testclass die browseronderdelen nabootst is testgereedschap. De gewone
website krijgt hierdoor geen classestructuur of framework. Gegenereerde code is
ondersteuning van Netlify; wijzigingen horen in de eigen bronbestanden.

Alle 85 offline tests en alle 16 syntaxchecks slagen na deze wijzigingen.
Er zijn geen echte Cloudflare-aanvragen, commits, pushes of deployments gedaan.

## 17. Aanvullende controle van de Netlify Function

In `netlify/functions/` staat één actieve functie:
`cloudflare-connections.mjs`. De browser gebruikt de route
`/.netlify/functions/cloudflare-connections`. De functie deelt naamvergelijking
en redactionele controles met `thread-topics.mjs` en `thread-editorial.mjs`.
Er is geen actieve Gemini-functie en er zijn geen extra bibliotheken nodig.

De serverlogica is na de eerdere vereenvoudiging behouden. Opnieuw gecontroleerd:

| Controle | Gedrag |
| --- | --- |
| Aanvraagmethode | Alleen POST met JSON; GET geeft 405. |
| Aanvraaggrootte | Maximaal 128 KiB, gemeten in UTF-8-bytes. |
| Invoer | Onderwerp, optionele broncontext en uitgesloten namen hebben type-, lengte- en tekencontroles. Onbekende velden worden geweigerd. |
| Geheime instellingen | Alleen gelezen uit de serveromgeving; niet opgenomen in browsercode of resultaten. |
| Cloudflare | Eén aanvraag zonder automatische herhaling; de bestaande modelkeuze blijft behouden. |
| Time-out | Twintig seconden op de server; de browser wacht maximaal 25 seconden. |
| Groot antwoord | Maximaal 32 KiB transportantwoord en 12.000 tekens modeluitvoer. |
| Resultaten | Nul tot drie geldige verbindingen; dubbele en bezochte namen verdwijnen. |
| Veilige fouten | Geen ruwe providerfouten of geheime instellingen in het antwoord. |
| Wachttijd | Binnen dezelfde warme serverinstantie minimaal tien seconden tussen aanvragen per client. |
| Aanvraaglimieten | Maximaal vijf aanvragen per client per tien minuten en twintig per serverinstantie per uur. |
| Gelijktijdigheid | Binnen dezelfde warme serverinstantie één AI-aanvraag tegelijk. |

Een nieuwe offline regressietest controleert geldige JSON van precies 128 KiB,
één byte te veel en tekst met meerbyte-tekens. Een te grote aanvraag moet stoppen
vóór een providerverzoek. De provider is in deze test volledig nagebootst.

Het servertestbestand heeft nu 23 inhoudelijke scenario's plus de overkoepelende
test: 24 geslaagde testresultaten. De volledige suite heeft 86 geslaagde tests.
Alle 16 JavaScript-syntaxchecks slagen. De actieve functie en de vier bestaande
gegenereerde build-/source-mapbestanden zijn bij deze aanvullende controle niet
gewijzigd. De gegenereerde lokale build bevat nog oudere bronversies; wijzigingen
horen in `netlify/functions/`, niet in die kopie.

Limieten in tijdelijk servergeheugen gelden niet gezamenlijk voor alle
Netlify-instanties. Er is geen waterdichte garantie tegen al het quotaverbruik.
Er is geen echte Cloudflare-aanvraag gedaan en geen nieuwe deployment getest of
gepubliceerd. De lokale projectkoppeling en omgevingsinstellingen zijn behouden.
