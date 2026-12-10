declare module "virtual:oltre-markdown-articles" {
  import type { Article } from "./lib/article-types";

  const articles: Article[];
  export default articles;
}
