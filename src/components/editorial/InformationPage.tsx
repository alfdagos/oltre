import type { InformationPage as InformationPageData } from "@/lib/information";

export function InformationPage({ page }: { page: InformationPageData }) {
  return (
    <article className="editorial-container py-12">
      <header className="max-w-4xl mb-10">
        <p className="kicker mb-5">OLTRE · Informazioni</p>
        <h1 className="page-title">{page.title}</h1>
        <p className="text-xl leading-relaxed max-w-2xl text-muted-foreground mt-7">
          {page.description}
        </p>
      </header>

      <div className="max-w-3xl border-t-2 border-rule pt-8">
        {page.sections.map((section) => (
          <section key={section.heading} className="mb-10">
            <h2 className="section-heading mb-5">{section.heading}</h2>
            <div className="article-body">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <aside className="max-w-3xl border-l-2 border-primary pl-5 py-1">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Questa pagina contiene informazioni provvisorie da completare con i dati effettivi del
          responsabile editoriale e del progetto prima del lancio pubblico.
        </p>
      </aside>
    </article>
  );
}
