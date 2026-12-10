import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { articles, sections } from "@/lib/editorial";
import { ArticleSources } from "@/components/editorial/ArticleSources";
import { Button } from "@/components/ui/button";
import { Story } from "@/components/editorial/Story";
import { articleSeo, pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/articolo/$slug")({
  loader: ({ params }) => {
    const article = articles.find((item) => item.slug === params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ params, loaderData }) =>
    loaderData
      ? articleSeo(params.slug)
      : pageSeo({
          title: "Pagina non disponibile",
          description: "La pagina richiesta non è disponibile su OLTRE.",
          path: `/articolo/${encodeURIComponent(params.slug)}`,
          unavailable: true,
        }),
  component: ArticlePage,
});

function ArticlePage() {
  const article = Route.useLoaderData();
  const section = sections.find((item) => item.slug === article.section);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const related = articles.filter((item) => item.slug !== article.slug).slice(0, 3);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <article className="editorial-container py-9">
      <Link
        to="/sezione/$slug"
        params={{ slug: article.section }}
        className="article-meta flex items-center gap-2 mb-8"
      >
        <ArrowLeft className="size-3" />
        {section?.label}
      </Link>
      <div className="max-w-4xl mx-auto">
        <p className="kicker mb-4">{section?.label}</p>
        <h1 className="page-title">{article.title}</h1>
        <p className="text-xl text-muted-foreground leading-relaxed mt-6">{article.excerpt}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 py-6 mt-4 border-t border-border">
          <p className="article-meta">
            DI {article.author.toUpperCase()} · {article.minutes} MIN DI LETTURA
          </p>
          <Button variant="ghost" size="sm" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? "Link copiato" : "Copia link"}
          </Button>
        </div>
        {copyError && (
          <p role="status" className="text-sm text-primary mb-4">
            Non è stato possibile copiare il link. Puoi copiarlo dalla barra degli indirizzi.
          </p>
        )}
        <figure>
          <img src={article.image} alt={article.alt} className="w-full aspect-[1.8] object-cover" />
          <figcaption className="article-meta mt-2">{article.imageCaption}</figcaption>
        </figure>
        <div className="max-w-[680px] mx-auto mt-8">
          {article.contentType === "demo" && (
            <p className="text-xs text-muted-foreground border-l-2 border-primary pl-4 leading-relaxed">
              CONTENUTO DIMOSTRATIVO — Un esempio del formato editoriale di OLTRE, non un’inchiesta
              pubblicata. I contenuti definitivi richiederanno verifica redazionale e fonti
              puntuali.
            </p>
          )}
          <div className="article-body">
            <ReactMarkdown>{article.bodyMarkdown}</ReactMarkdown>
          </div>
          <ArticleSources sources={article.sources} />
          {article.contentType === "demo" && (
            <section className="mt-10 border-y border-border py-6">
              <h2 className="kicker text-foreground mb-3">Per approfondire</h2>
              <a
                href="https://www.salute.gov.it/"
                target="_blank"
                rel="noreferrer"
                className="text-sm underline underline-offset-4"
              >
                Ministero della Salute — Informazioni e sicurezza alimentare
              </a>
              <br />
              <a
                href="https://www.efsa.europa.eu/it"
                target="_blank"
                rel="noreferrer"
                className="text-sm underline underline-offset-4 inline-block mt-3"
              >
                EFSA — Autorità europea per la sicurezza alimentare
              </a>
              <p className="article-meta mt-3">Risorse istituzionali di riferimento generale.</p>
            </section>
          )}
        </div>
      </div>
      <section className="mt-16 section-rule">
        <h2 className="section-heading mb-7">La storia continua</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {related.map((item) => (
            <Story key={item.slug} article={item} />
          ))}
        </div>
      </section>
    </article>
  );
}
