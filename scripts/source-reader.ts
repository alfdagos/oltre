import { JSDOM } from "jsdom";
import {
  MAX_FEED_BYTES,
  type FeedCandidate,
  type FeedDefinition,
  type FeedFetch,
} from "./feed-collector";

const MAX_SOURCE_CHARS = 16000;

export async function readSourceMaterial(
  candidate: FeedCandidate,
  feed: FeedDefinition,
  fetcher: FeedFetch = fetch,
) {
  const domains = feed.itemDomains ?? [feed.domain];

  function validateUrl(url: URL) {
    if (
      url.protocol !== "https:" ||
      !domains.includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    ) {
      throw new Error("Source URL is outside the authorized HTTPS hosts.");
    }
  }

  let url = new URL(candidate.url);
  const signal = AbortSignal.timeout(15000);

  for (let redirects = 0; redirects <= 3; redirects++) {
    validateUrl(url);

    const response = await fetcher(url.href, {
      redirect: "manual",
      signal,
      headers: { Accept: "text/html" },
    });

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      const location = response.headers.get("location");
      if (!location || redirects === 3) {
        throw new Error("Invalid source redirect.");
      }
      url = new URL(location, url);
      continue;
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`Source returned HTTP ${response.status}.`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.split(";")[0]?.trim().toLowerCase() !== "text/html") {
      await response.body?.cancel();
      throw new Error("Unsupported source content type.");
    }

    if (Number(response.headers.get("content-length")) > MAX_FEED_BYTES) {
      await response.body?.cancel();
      throw new Error("Source exceeds size limit.");
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("Source body is missing.");

    const chunks: Uint8Array[] = [];
    let size = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        size += value.byteLength;
        if (size > MAX_FEED_BYTES) {
          await reader.cancel();
          throw new Error("Source exceeds size limit.");
        }

        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    const document = new JSDOM(Buffer.concat(chunks), {
      contentType,
      url: url.href,
    });

    try {
      const root = document.window.document;

      root
        .querySelectorAll(
          "script, style, nav, footer, header, aside, iframe, form, noscript, [hidden], [aria-hidden=true]",
        )
        .forEach((element) => element.remove());

      const article = root.querySelector("main article, article, main, [role=main]");
      if (!article) throw new Error("No identifiable source article.");

      const text = article.textContent?.replace(/\s+/g, " ").trim() ?? "";

      if (text.length < 200) {
        throw new Error("Insufficient source material.");
      }

      if (text.length > MAX_SOURCE_CHARS) {
        throw new Error("Source exceeds editorial context limit.");
      }

      return { candidate, text };
    } finally {
      document.window.close();
    }
  }

  throw new Error("Source redirect limit exceeded.");
}
