export const sectionSlugs = [
  "inchieste",
  "etichette",
  "industria",
  "allerte",
  "acquisti",
] as const;

export type SectionSlug = (typeof sectionSlugs)[number];

const sectionDetails: Record<SectionSlug, { label: string; description: string }> = {
  inchieste: {
    label: "Inchieste",
    description: "Le domande scomode, i documenti, le storie che meritano di essere raccontate.",
  },
  etichette: {
    label: "Dentro l’etichetta",
    description: "Parole, ingredienti e promesse: impariamo a leggere ciò che compriamo.",
  },
  industria: {
    label: "Industria & potere",
    description: "Le filiere e le scelte che determinano ciò che arriva sulle nostre tavole.",
  },
  allerte: {
    label: "Allerte alimentari",
    description: "Come orientarsi tra richiami, precauzioni e informazioni ufficiali.",
  },
  acquisti: {
    label: "Acquisto consapevole",
    description: "Strumenti concreti per scegliere, senza slogan e senza allarmismi.",
  },
};

export const sections = sectionSlugs.map((slug) => ({ slug, ...sectionDetails[slug] }));
