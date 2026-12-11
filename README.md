# Oltre. Guardare oltre l'etichetta

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/360179a1-d4cc-4f4d-8815-12cadaccdf85).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Articoli

Ogni articolo è `content/articles/<slug>.md`: il nome del file diventa lo slug della rotta. Il front
matter richiede `title`, `excerpt`, `contentType`, `publishedAt`, `section`, `image`, `alt`,
`imageCaption`, `minutes` e `author`. `contentType` è `demo` oppure `editorial`: i demo accettano
`publishedAt` in formato `YYYY-MM-DD`; gli editoriali richiedono un timestamp ISO in UTC e almeno una
fonte. Ogni fonte contiene `title`, URL HTTPS, `publisher` e `date` (`YYYY-MM-DD`). `tags` è
facoltativo. `section` deve corrispondere a una sezione definita in `src/lib/sections.ts`; `image` è
un percorso relativo a `public/`. Gli articoli sono ordinati dal più recente e non usano più `order`.

```md
---
title: "Titolo dell’articolo"
excerpt: "Breve descrizione per archivi e homepage."
contentType: demo
publishedAt: "2026-12-10"
section: inchieste
image: images/olive.jpg
alt: "Descrizione dell’immagine"
imageCaption: "Immagine illustrativa"
minutes: 5
author: "Redazione OLTRE"
---

Testo dell’articolo in Markdown.
```

In sviluppo, le modifiche agli articoli ricaricano il sito; in build, front matter e immagine vengono
validati. Le fonti degli articoli sono mostrate nella pagina e incluse nelle citazioni JSON-LD.

## Piano editoriale e automazione

OLTRE resta il progetto e il repository di riferimento: non si crea un secondo sito e non si copiano
workflow da DARK SIGNAL. Si estendono rotte, modello Markdown e deploy già presenti, preservando gli
URL pubblicati (`/articolo/<slug>` e `/sezione/<slug>`).

### Decisioni editoriali

- **Categorie:** si mantengono le cinque sezioni e i relativi slug attuali, evitando rotture dei link.
  La tassonomia proposta per gli articoli si ricompone così:

  | Tema proposto | Sezione OLTRE |
  | --- | --- |
  | Richiami | `allerte` |
  | Etichette | `etichette` |
  | Frodi | `inchieste` |
  | Industria | `industria` |
  | Ingredienti | `etichette` |
  | Consigli d'acquisto | `acquisti` |

  Tag specifici potranno distinguere frodi, ingredienti e argomenti affini negli archivi.
- **Fonti obbligatorie:** ogni articolo informativo deve citare almeno una fonte con titolo,
  URL HTTPS, editore e data originale. Questi dati devono provenire dalla fonte verificata, non
  essere inventati o ricostruiti dal modello; la pagina articolo deve mostrarli chiaramente.
- **Date distinte:** `sources[].date` è la data originale della fonte; `publishedAt` è la data e ora
  effettiva di pubblicazione dell'articolo, in UTC, assegnata al merge approvato, non alla
  generazione della bozza.
- **Slug stabili:** i file restano `content/articles/<slug>.md`; la data non entra nel nome file o
  nell'URL. Nel modello editoriale finale gli articoli si ordinano per `publishedAt` decrescente;
  `order`, che oggi controlla manualmente l'articolo in evidenza, verrà rimosso.
- **Revisione umana obbligatoria:** l'automazione propone una pull request; nessun contenuto generato
  viene pubblicato direttamente su `main`. Il deploy esistente resta attivo sul branch principale e
  pubblica dopo il merge.
- **Nessun articolo di ripiego:** la schedulazione è best-effort, non garantisce un articolo al
  giorno. Se non c'è una notizia verificabile o la revisione fallisce, non si pubblica nulla e il
  fallimento va segnalato.
- **Fonti e sicurezza:** si parte da fonti primarie italiane ed europee, ammettendo altre testate
  solo dopo verifica manuale di feed, dominio e condizioni d'accesso. Lettura HTTPS con timeout e
  limite di dimensione; rifiuto di redirect fuori dominio e nessun aggiramento di blocchi.
- **Standard di pubblicazione:** niente consigli medici; fatti, accuse, rischi potenziali e studi
  preliminari vanno distinti e attribuiti. Si nomina un marchio solo se presente nella fonte e si
  riporta la replica aziendale quando disponibile. Affiliazioni e sponsorizzazioni, se introdotte,
  devono essere dichiarate e separate dai contenuti editoriali.

### Contratto Markdown e stato dell'implementazione

Il modello e il validatore supportano `contentType: editorial`, timestamp ISO UTC, fonti HTTPS
obbligatorie con data originale e tag. `contentType: demo` mantiene il formato data semplice e può
omettere le fonti, così i contenuti dimostrativi esistenti restano esplicitamente distinguibili.
L'ordinamento e la homepage usano `publishedAt`; il campo `order` è stato rimosso. Per i contenuti
editoriali la data strutturata è pubblicata solo dopo che esiste una data effettiva; i demo non
pubblicano date editoriali nei dati SEO.

Questo è un articolo pilota con fonte istituzionale verificata:

```yaml
contentType: editorial
publishedAt: "YYYY-MM-DDTHH:mm:ssZ"
sources:
  - title: "Regolamento (CE) n. 1924/2006"
    url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/ita"
    publisher: "Parlamento europeo e Consiglio dell'Unione europea"
    date: "2006-12-30"
tags:
  - etichette
```

Il timestamp resta un segnaposto finché l'articolo non viene approvato e pubblicato. Il caso pilota
presente in `content/articles/senza-zuccheri.md` resta marcato come demo, ma mostra il riferimento
ufficiale al Regolamento (CE) n. 1924/2006 di EUR-Lex. Parser, ricerca per tag, rendering delle fonti,
ordinamento e dati strutturati sono coperti da test.

L'allowlist in `content/feeds.json` contiene solo feed istituzionali raggiungibili e dichiarati dalle
rispettive fonti:

| Fonte | Feed e verifica | Decisione e limiti |
| --- | --- | --- |
| EFSA | [News RSS](https://www.efsa.europa.eu/en/press/rss), elencato nella [pagina ufficiale dei feed](https://www.efsa.europa.eu/en/rss); verificato il 10 dicembre 2026. | Attivo. Utile per valutazioni e notizie UE sulla sicurezza alimentare. Le condizioni per interrogazioni automatizzate non sono state confermate: non abilita da solo una schedulazione. |
| Commissione europea, DG SANTE | [Food Safety News RSS](https://food.ec.europa.eu/node/2/rss_en), collegato dalla [pagina ufficiale delle notizie](https://food.ec.europa.eu/food-safety-news_en); verificato l'11 dicembre 2026. | Attivo. Il feed è più ampio della sola sicurezza alimentare e produce anche voci ripetute o poco pertinenti: richiede selezione umana. La Commissione dichiara la licenza [CC BY 4.0](https://commission.europa.eu/legal-notice_en) per i contenuti UE, salvo avvisi specifici; verificare sempre il singolo contenuto. |

`bun run feeds:check` controlla gli endpoint live e mostra candidati, senza scaricare il testo degli
articoli, generare bozze o pubblicare. Il collector conserva solo nome del feed, editore, titolo, URL
e data dichiarata; limita la raccolta agli ultimi 30 giorni, a 12 candidati e 2 per editore,
applicando HTTPS, host verificati, timeout, limite di 2 MB e rifiuto dei redirect verso altri host.
Sono verificati gli endpoint live e la loro forma; i test automatici usano fixture e fetch mock, non
siti live.

#### Fonti valutate ma non abilitate

- **Ministero della Salute:** i tentativi sul feed RSS del portale e sulle pagine di sicurezza
  alimentare/richiami sono stati bloccati dalla pagina di protezione anti-bot nella verifica
  automatizzata. Non è stato possibile confermare un feed raggiungibile né le condizioni d'uso;
  non viene inserito nell'allowlist. Le pagine ufficiali dei richiami restano una fonte da verificare
  manualmente, non un endpoint da raschiare.
- **Istituto Superiore di Sanità (ISS):** la sezione [News](https://www.iss.it/news) pubblica notizie,
  ma non è stato trovato un feed documentato; il percorso `/rss` è stato respinto/non verificabile.
  Non viene usato finché l'ISS non espone un endpoint RSS o API ufficiale e accessibile.
- **RASFF:** la Commissione descrive il [RASFF Window e il portale consumatori](https://food.ec.europa.eu/food-safety/rasff_en)
  come accesso pubblico a informazioni riassuntive sulle notifiche e sui richiami. Non è stato
  verificato un feed RSS per questi dati; non si automatizza l'estrazione dal portale.
- **ANSA Terra&Gusto:** esclusa perché il feed dichiara "FOR PERSONAL USE ONLY".

**Punto di arresto del rollout:** la allowlist conta due feed UE, ma nessuna fonte italiana con
endpoint automatizzabile verificato; inoltre restano da chiarire le condizioni di accesso automatico
di EFSA. La raccolta è quindi solo uno strumento manuale di scouting, non una pipeline editoriale.
Prima di schedulare o generare pull request servono almeno una fonte istituzionale italiana
documentata e raggiungibile, conferma delle condizioni d'uso delle fonti abilitate, revisione umana
dei candidati e una prova end-to-end. Nessuna notizia raccolta costituisce da sola una fonte
sufficiente per un articolo.

### Pagine e attivazione

La pagina `/la-testata` dovrà spiegare metodo e uso dell'automazione. Prima del lancio pubblico
vanno inoltre predisposte pagine per `/disclaimer`, `/correzioni-e-replica`, `/trasparenza`,
`/privacy` e `/contatti`, completandole con informazioni reali sul responsabile e sui canali di
contatto e includendole nel prerender e nella sitemap. Nessun dato legale o contatto va inventato.

Ordine di lavoro restante: ottenere documentazione o conferma ufficiale di un endpoint italiano
raggiungibile e delle relative condizioni d'uso, e chiarire quelle di EFSA; solo dopo realizzare il
generatore con apertura di pull request, fare una prova manuale end-to-end e valutare la
schedulazione. Le credenziali del provider vanno conservate nei GitHub Actions Secrets, mai nel
repository o nel frontend.

## SEO e GitHub Pages

Canonical, URL social e sitemap usano l'indirizzo pubblico configurato in `src/lib/site.ts`.
Aggiorna `SITE_URL` se cambia dominio o percorso del sito. La build genera `sitemap.xml` con la
homepage, la testata, le sezioni e gli articoli Markdown; `robots.txt` dichiara la sitemap. Le pagine
articolo non pubblicano date strutturate finché le date editoriali restano dimostrative.

Su GitHub Pages di progetto questi file sono serviti sotto `/oltre/`. I crawler standard cercano
`robots.txt` alla radice del dominio (`/robots.txt`), quindi invia
`https://alfdagos.github.io/oltre/sitemap.xml` direttamente in Google Search Console.
