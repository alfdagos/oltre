import type { SectionSlug } from "./sections";

export type ArticleSource = {
  title: string;
  url: string;
  publisher: string;
  date: string;
};

export type Article = {
  slug: string;
  contentType: "demo" | "editorial";
  publishedAt: string;
  section: SectionSlug;
  title: string;
  excerpt: string;
  image: string;
  alt: string;
  imageCaption: string;
  minutes: number;
  author: string;
  sources: ArticleSource[];
  tags: string[];
  bodyMarkdown: string;
};
