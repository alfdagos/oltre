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
