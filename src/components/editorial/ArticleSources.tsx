import type { ArticleSource } from "@/lib/article-types";
import { formatArticleDate } from "@/lib/editorial";

export function ArticleSources({ sources }: { sources: ArticleSource[] }) {
  if (sources.length === 0) return null;

  return (
    <section className="mt-10 border-y border-border py-6" aria-labelledby="article-sources-title">
      <h2 id="article-sources-title" className="kicker text-foreground mb-4">
        Fonti
      </h2>
      <ol className="space-y-4">
        {sources.map((source, index) => (
          <li key={`${source.url}-${index}`}>
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm underline underline-offset-4"
            >
              {source.title}
            </a>
            <p className="article-meta mt-1">
              {source.publisher} ·{" "}
              <time dateTime={source.date}>{formatArticleDate(source.date)}</time>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
