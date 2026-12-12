import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { z } from "zod";

export const MAX_FEED_BYTES = 2 * 1024 * 1024;
export const FEED_MAX_AGE_DAYS = 30;
export const MAX_FEED_CANDIDATES = 12;
export const MAX_CANDIDATES_PER_PUBLISHER = 2;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isValidDomain(value: string) {
  return (
    value.length <= 253 &&
    value.includes(".") &&
    value.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label))
  );
}

function hasUrlCredentials(value: string) {
  return /^https:\/\/[^/?#]*@/i.test(value);
}

function isHttpsUrlOnHost(value: string, domain: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === domain &&
      !hasUrlCredentials(value) &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.hash
    );
  } catch {
    return false;
  }
}

const feedDefinitionSchema = z
  .object({
    name: z.string().trim().min(1),
    publisher: z.string().trim().min(1),
    domain: z.string().refine(isValidDomain, "Expected a lowercase fully-qualified hostname."),
    itemDomains: z
      .array(z.string().refine(isValidDomain, "Expected a lowercase fully-qualified hostname."))
      .min(1)
      .optional(),
    url: z.string().url(),
    documentationUrl: z.string().url(),
    verifiedOn: z.string().refine(isIsoDate, "Expected a valid YYYY-MM-DD date."),
  })
  .strict()
  .superRefine((feed, context) => {
    for (const key of ["url", "documentationUrl"] as const) {
      if (!isHttpsUrlOnHost(feed[key], feed.domain)) {
        context.addIssue({
          code: "custom",
          path: [key],
          message: `Must use HTTPS on the exact verified host ${feed.domain}, without credentials or a fragment.`,
        });
      }
    }
  });

const feedConfigurationSchema = z
  .object({ feeds: z.array(feedDefinitionSchema).min(1) })
  .strict()
  .superRefine(({ feeds }, context) => {
    const urls = new Set<string>();
    for (const [index, feed] of feeds.entries()) {
      const normalizedUrl = new URL(feed.url).href;
      if (urls.has(normalizedUrl)) {
        context.addIssue({
          code: "custom",
          path: ["feeds", index, "url"],
          message: "Feed URLs must be unique.",
        });
      }
      urls.add(normalizedUrl);
    }
  });

export type FeedDefinition = z.infer<typeof feedDefinitionSchema>;

export type FeedCandidate = {
  feedName: string;
  publisher: string;
  title: string;
  url: string;
  publishedAt: string;
};

export type FeedFetch = (input: string, init?: RequestInit) => Promise<Response>;

type FeedParseResult = {
  candidates: FeedCandidate[];
  warnings: string[];
};

type RecordValue = Record<string, unknown>;

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseTagValue: false,
  trimValues: true,
  processEntities: true,
  maxNestedTags: 100,
});

function asRecord(value: unknown): RecordValue | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as RecordValue)
    : undefined;
}

function asArray(value: unknown): unknown[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function readText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(readText).join(" ");

  const record = asRecord(value);
  if (!record) return "";

  return readText(record["#text"] ?? record["#cdata"] ?? "");
}

function readAtomLink(value: unknown) {
  for (const item of asArray(value)) {
    const link = asRecord(item);
    if (!link) {
      const text = readText(item);
      if (text) return text;
      continue;
    }

    const relation = readText(link["@_rel"]).toLowerCase();
    const href = readText(link["@_href"]);
    if (href && (!relation || relation === "alternate")) return href;
  }

  return "";
}

function sanitizeTitle(value: string) {
  let sanitized = "";
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    sanitized += codePoint < 0x20 || (codePoint >= 0x7f && codePoint <= 0x9f) ? " " : character;
  }
  return sanitized.replace(/\s+/g, " ").trim();
}

function normalizeTitle(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function similarTitles(left: string, right: string) {
  const a = normalizeTitle(left);
  const b = normalizeTitle(right);

  if (!a || !b) return false;
  if (a === b) return true;

  const first = new Set(a.split(" "));
  const second = new Set(b.split(" "));

  if (first.size < 5 || second.size < 5) return false;

  const shared = [...first].filter((word) => second.has(word)).length;
  return shared / new Set([...first, ...second]).size >= 0.85;
}

function normalizedCandidateUrl(value: string, domains: readonly string[]) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Entry URL is not absolute.");
  }

  if (
    url.protocol !== "https:" ||
    !domains.includes(url.hostname) ||
    hasUrlCredentials(value) ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw new Error(`Entry URL must use HTTPS on a verified item host (${domains.join(", ")}).`);
  }

  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.+|fbclid|gclid|mc_cid|mc_eid)$/i.test(key)) {
      url.searchParams.delete(key);
    }
  }
  url.searchParams.sort();
  return url.href;
}

function toCandidate(
  feed: FeedDefinition,
  index: number,
  titleValue: unknown,
  urlValue: unknown,
  dateValue: unknown,
  warnings: string[],
): FeedCandidate | undefined {
  const title = sanitizeTitle(readText(titleValue));
  const rawUrl = readText(urlValue).trim();
  const rawDate = readText(dateValue).trim();

  if (!title || title.length > 500 || !rawDate) {
    warnings.push(`Skipped entry ${index + 1}: missing or invalid title/date.`);
    return undefined;
  }

  let url: string;
  try {
    url = normalizedCandidateUrl(rawUrl, feed.itemDomains ?? [feed.domain]);
  } catch (error) {
    warnings.push(`Skipped entry ${index + 1}: ${errorMessage(error)}`);
    return undefined;
  }

  const timestamp = Date.parse(rawDate);
  if (Number.isNaN(timestamp)) {
    warnings.push(`Skipped entry ${index + 1}: publication date is not parseable.`);
    return undefined;
  }

  return {
    feedName: feed.name,
    publisher: feed.publisher,
    title,
    url,
    publishedAt: new Date(timestamp).toISOString(),
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function deduplicateParsedCandidates(
  candidates: FeedCandidate[],
  warnings: string[],
): FeedParseResult {
  const uniqueCandidates = new Map<string, FeedCandidate>();
  for (const candidate of candidates) {
    if (uniqueCandidates.has(candidate.url)) {
      warnings.push("Skipped duplicate URL.");
      continue;
    }
    uniqueCandidates.set(candidate.url, candidate);
  }
  return { candidates: [...uniqueCandidates.values()], warnings };
}

export function parseFeedXml(xml: string, feed: FeedDefinition): FeedParseResult {
  feedDefinitionSchema.parse(feed);
  if (new TextEncoder().encode(xml).byteLength > MAX_FEED_BYTES) {
    throw new Error(`Feed exceeds the ${MAX_FEED_BYTES}-byte limit.`);
  }
  if (/<!DOCTYPE\b/i.test(xml)) {
    throw new Error("DOCTYPE declarations are not allowed in feeds.");
  }

  const validation = XMLValidator.validate(xml);
  if (validation !== true) {
    throw new Error(`Malformed XML feed at line ${validation.err.line}: ${validation.err.msg}`);
  }

  const document = asRecord(xmlParser.parse(xml));
  if (!document) throw new Error("Feed XML has no document root.");

  const candidates: FeedCandidate[] = [];
  const warnings: string[] = [];
  const rss = asRecord(document["rss"]);
  const atom = asRecord(document["feed"] ?? document["atom:feed"]);

  if (rss) {
    const channel = asRecord(rss["channel"]);
    if (!channel) throw new Error("RSS feed has no channel element.");

    for (const [index, item] of asArray(channel["item"]).entries()) {
      const entry = asRecord(item);
      if (!entry) {
        warnings.push(`Skipped entry ${index + 1}: expected an RSS item.`);
        continue;
      }

      const candidate = toCandidate(
        feed,
        index,
        entry["title"],
        entry["link"],
        entry["pubDate"] ?? entry["dc:date"],
        warnings,
      );
      if (candidate) candidates.push(candidate);
    }

    return deduplicateParsedCandidates(candidates, warnings);
  }

  if (atom) {
    for (const [index, item] of asArray(atom["entry"]).entries()) {
      const entry = asRecord(item);
      if (!entry) {
        warnings.push(`Skipped entry ${index + 1}: expected an Atom entry.`);
        continue;
      }

      const candidate = toCandidate(
        feed,
        index,
        entry["title"],
        readAtomLink(entry["link"]),
        entry["published"] ?? entry["updated"],
        warnings,
      );
      if (candidate) candidates.push(candidate);
    }

    return deduplicateParsedCandidates(candidates, warnings);
  }

  throw new Error("Unsupported feed format: expected RSS 2.0 or Atom.");
}

async function readResponseText(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
  if (
    mediaType &&
    !["application/rss+xml", "application/atom+xml", "application/xml", "text/xml"].includes(
      mediaType,
    )
  ) {
    throw new Error(`Unexpected feed content type: ${mediaType}.`);
  }

  const contentLength = response.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength) && Number(contentLength) > MAX_FEED_BYTES) {
    throw new Error(`Feed exceeds the ${MAX_FEED_BYTES}-byte limit.`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("Feed response has no readable body.");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_FEED_BYTES) {
        await reader.cancel();
        throw new Error(`Feed exceeds the ${MAX_FEED_BYTES}-byte limit.`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const headerCharset = contentType.match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1];
  const declaration = new TextDecoder("ascii").decode(bytes.subarray(0, 256));
  const xmlCharset = declaration.match(/<\?xml[^>]*encoding=["']([^"']+)["']/i)?.[1];
  try {
    return new TextDecoder(headerCharset ?? xmlCharset ?? "utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    throw new Error(`Unable to decode feed response: ${errorMessage(error)}`, { cause: error });
  }
}

export async function fetchFeedXml(feed: FeedDefinition, fetcher: FeedFetch = fetch) {
  feedDefinitionSchema.parse(feed);
  let url = new URL(feed.url);

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    const response = await fetcher(url.href, {
      headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
      redirect: "manual",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location)
        throw new Error(`Feed returned redirect status ${response.status} without a location.`);
      if (redirectCount === MAX_REDIRECTS) throw new Error("Feed exceeded the redirect limit.");

      const redirectedUrl = new URL(location, url);
      if (!isHttpsUrlOnHost(redirectedUrl.href, feed.domain)) {
        throw new Error("Feed redirect left the verified HTTPS host.");
      }
      url = redirectedUrl;
      continue;
    }

    if (!response.ok) throw new Error(`Feed returned HTTP ${response.status}.`);
    return readResponseText(response);
  }

  throw new Error("Feed redirect limit exceeded.");
}

export async function readFeedConfiguration(
  filePath = resolve(process.cwd(), "content", "feeds.json"),
): Promise<FeedDefinition[]> {
  return parseFeedConfiguration(await readFile(filePath, "utf8"));
}

export function parseFeedConfiguration(source: string): FeedDefinition[] {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch (error) {
    throw new Error("Feed configuration is not valid JSON.", { cause: error });
  }

  const result = feedConfigurationSchema.safeParse(value);
  if (!result.success) {
    throw new Error(`Invalid feed configuration: ${result.error.message}`, { cause: result.error });
  }

  return result.data.feeds;
}

export async function collectFeedCandidates(
  feedDefinitions: FeedDefinition[],
  fetcher: FeedFetch = fetch,
  options: {
    now?: Date;
    publishedArticles?: readonly {
      title: string;
      sources: readonly { title: string; url: string }[];
    }[];
  } = {},
) {
  const config = feedConfigurationSchema.safeParse({ feeds: feedDefinitions });
  if (!config.success) {
    throw new Error(`Invalid feed configuration: ${config.error.message}`, { cause: config.error });
  }

  const warnings: string[] = [];
  const candidatesByUrl = new Map<string, FeedCandidate>();
  const now = options.now ?? new Date();
  const nowTimestamp = now.getTime();
  if (Number.isNaN(nowTimestamp)) throw new Error("Feed collection reference date is invalid.");
  const oldestAllowedTimestamp = nowTimestamp - FEED_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  let successfulFeeds = 0;
  let failedFeeds = 0;

  for (const feed of config.data.feeds) {
    try {
      const xml = await fetchFeedXml(feed, fetcher);
      const parsed = parseFeedXml(xml, feed);
      successfulFeeds += 1;
      warnings.push(
        ...parsed.warnings.map((warning) => `Feed "${feed.name}" (${feed.url}): ${warning}`),
      );

      for (const candidate of parsed.candidates) {
        const publishedAt = Date.parse(candidate.publishedAt);
        if (publishedAt > nowTimestamp) {
          warnings.push(
            `Feed "${feed.name}" (${feed.url}): skipped future-dated candidate "${candidate.title}".`,
          );
          continue;
        }
        if (publishedAt < oldestAllowedTimestamp) {
          warnings.push(
            `Feed "${feed.name}" (${feed.url}): skipped candidate outside the ${FEED_MAX_AGE_DAYS}-day window.`,
          );
          continue;
        }
        if (candidatesByUrl.has(candidate.url)) {
          warnings.push(`Feed "${feed.name}" (${feed.url}): skipped duplicate URL.`);
          continue;
        }
        candidatesByUrl.set(candidate.url, candidate);
      }
    } catch (error) {
      failedFeeds += 1;
      warnings.push(`Skipped feed "${feed.name}" (${feed.url}): ${errorMessage(error)}`);
    }
  }

  const rankedCandidates = [...candidatesByUrl.values()].sort((left, right) =>
    right.publishedAt.localeCompare(left.publishedAt),
  );
  const candidates: FeedCandidate[] = [];
  const publisherCounts = new Map<string, number>();

  const publishedArticles = options.publishedArticles ?? [];

  for (const candidate of rankedCandidates) {
    const alreadyPublished = publishedArticles.some(
      (article) =>
        similarTitles(article.title, candidate.title) ||
        article.sources.some((source) => {
          const url = new URL(source.url);
          return (
            normalizedCandidateUrl(source.url, [url.hostname]) === candidate.url ||
            similarTitles(source.title, candidate.title)
          );
        }),
    );

    if (alreadyPublished) {
      warnings.push(`Skipped already covered candidate: "${candidate.title}".`);
      continue;
    }

    if (candidates.some((existing) => similarTitles(existing.title, candidate.title))) {
      warnings.push(`Skipped candidate with a similar title: "${candidate.title}".`);
      continue;
    }

    if (candidates.length === MAX_FEED_CANDIDATES) {
      warnings.push(
        `Skipped remaining candidates after the global limit of ${MAX_FEED_CANDIDATES}.`,
      );
      break;
    }

    const publisherKey = candidate.publisher.trim().toLocaleLowerCase("en");
    const publisherCount = publisherCounts.get(publisherKey) ?? 0;
    if (publisherCount === MAX_CANDIDATES_PER_PUBLISHER) {
      warnings.push(
        `Skipped candidate from "${candidate.publisher}" after the limit of ${MAX_CANDIDATES_PER_PUBLISHER} per publisher.`,
      );
      continue;
    }

    publisherCounts.set(publisherKey, publisherCount + 1);
    candidates.push(candidate);
  }

  return { candidates, warnings, successfulFeeds, failedFeeds };
}
