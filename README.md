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

Ogni articolo è `content/articles/<slug>.md`: il nome del file diventa lo slug della rotta. I metadati
richiesti nel front matter YAML sono `title`, `excerpt`, `publishedAt` (`YYYY-MM-DD`), `section`,
`order`, `image`, `alt`, `imageCaption`, `minutes` e `author`. `section` deve corrispondere a una
sezione definita in `src/lib/sections.ts`; `image` è un percorso relativo a `public/`.

```md
---
title: "Titolo dell’articolo"
excerpt: "Breve descrizione per archivi e homepage."
publishedAt: "2026-12-10"
section: inchieste
order: 0
image: images/olive.jpg
alt: "Descrizione dell’immagine"
imageCaption: "Immagine illustrativa"
minutes: 5
author: "Redazione OLTRE"
---

Testo dell’articolo in Markdown.
```

In sviluppo, le modifiche agli articoli ricaricano il sito; in build, front matter e immagine vengono
validati.

## SEO e GitHub Pages

Canonical, URL social e sitemap usano l'indirizzo pubblico configurato in `src/lib/site.ts`.
Aggiorna `SITE_URL` se cambia dominio o percorso del sito. La build genera `sitemap.xml` con la
homepage, la testata, le sezioni e gli articoli Markdown; `robots.txt` dichiara la sitemap. Le pagine
articolo non pubblicano date strutturate finché le date editoriali restano dimostrative.

Su GitHub Pages di progetto questi file sono serviti sotto `/oltre/`. I crawler standard cercano
`robots.txt` alla radice del dominio (`/robots.txt`), quindi invia
`https://alfdagos.github.io/oltre/sitemap.xml` direttamente in Google Search Console.
