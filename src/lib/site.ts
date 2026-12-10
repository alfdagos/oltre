export const SITE_URL = "https://alfdagos.github.io/oltre/";

const siteOrigin = new URL(SITE_URL).origin;
const sitePath = new URL(SITE_URL).pathname;

export function absolutePageUrl(path: string) {
  const suffixIndex = path.search(/[?#]/);
  const pathname = suffixIndex < 0 ? path : path.slice(0, suffixIndex);
  const suffix = suffixIndex < 0 ? "" : path.slice(suffixIndex);
  const route = pathname.replace(/^\/+|\/+$/g, "");

  return new URL(`${route ? `${route}/` : ""}${suffix}`, SITE_URL).href;
}

export function absoluteAssetUrl(path: string) {
  const normalizedPath = `/${path.replace(/^\/+/, "")}`;
  if (normalizedPath.startsWith(sitePath)) {
    return new URL(normalizedPath, siteOrigin).href;
  }

  return new URL(normalizedPath.slice(1), SITE_URL).href;
}

export function createSitemapXml(paths: string[]) {
  const urls = [...new Set(paths.map(absolutePageUrl))];
  const entries = urls.map((url) => `  <url><loc>${url.replace(/&/g, "&amp;")}</loc></url>`);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}
