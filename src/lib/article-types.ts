import type { SectionSlug } from "./sections";

export type Article = {
  slug: string;
  order: number;
  publishedAt: string;
  section: SectionSlug;
  title: string;
  excerpt: string;
  image: string;
  alt: string;
  imageCaption: string;
  minutes: number;
  author: string;
  bodyMarkdown: string;
};
