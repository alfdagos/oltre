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
ordinamento e dati strutturati sono coperti da test. La raccolta dei feed e la generazione automatica
non sono ancora implementate.

### Pagine e attivazione

La pagina `/la-testata` dovrà spiegare metodo e uso dell'automazione. Prima del lancio pubblico
vanno inoltre predisposte pagine per `/disclaimer`, `/correzioni-e-replica`, `/trasparenza`,
`/privacy` e `/contatti`, completandole con informazioni reali sul responsabile e sui canali di
contatto e includendole nel prerender e nella sitemap. Nessun dato legale o contatto va inventato.

Ordine di lavoro restante: verificare una lista finita di feed con fixture e mock; realizzare il
generatore con apertura di pull request; fare una prova manuale end-to-end e solo dopo abilitare la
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
