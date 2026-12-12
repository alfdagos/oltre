import { describe, expect, it, vi } from "vitest";
import {
  collectFeedCandidates,
  MAX_FEED_BYTES,
  parseFeedConfiguration,
  parseFeedXml,
  type FeedDefinition,
  type FeedFetch,
} from "./feed-collector";

const feed: FeedDefinition = {
  name: "EFSA News",
  publisher: "European Food Safety Authority",
  domain: "www.efsa.europa.eu",
  url: "https://www.efsa.europa.eu/en/press/rss",
  documentationUrl: "https://www.efsa.europa.eu/en/rss",
  verifiedOn: "2026-12-10",
};
const referenceDate = new Date("2026-12-10T12:00:00.000Z");

const rssFixture = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>EFSA News</title>
  <item>
    <title><![CDATA[Food safety & consumer notice]]></title>
    <link>https://www.efsa.europa.eu/en/news/notice?utm_source=feed#summary</link>
    <pubDate>Thu, 10 Dec 2026 10:57:53 +0100</pubDate>
  </item>
  <item>
    <title>Duplicate title</title>
    <link>https://www.efsa.europa.eu/en/news/notice</link>
    <pubDate>Thu, 10 Dec 2026 10:57:53 +0100</pubDate>
  </item>
  <item>
    <title>External item</title>
    <link>https://outside.example/news</link>
    <pubDate>Thu, 10 Dec 2026 10:57:53 +0100</pubDate>
  </item>
</channel></rss>`;

const atomFixture = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <title>EFSA study update</title>
    <link rel="alternate" href="https://www.efsa.europa.eu/en/news/study" />
    <published>2026-12-09T12:00:00Z</published>
  </entry>
</feed>`;

function configuration(feeds: FeedDefinition[]) {
  return JSON.stringify({ feeds });
}

function xmlResponse(xml: string) {
  return new Response(xml, {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
}

describe("feed configuration and collection", () => {
  it("loads a verified HTTPS feed and rejects a different host", () => {
    expect(parseFeedConfiguration(configuration([feed]))).toEqual([feed]);
    expect(() =>
      parseFeedConfiguration(
        configuration([{ ...feed, url: "https://attacker.example/feed.xml" }]),
      ),
    ).toThrow(/exact verified host/i);
    expect(() =>
      parseFeedConfiguration(configuration([{ ...feed, url: "https://@www.efsa.europa.eu/feed" }])),
    ).toThrow(/credentials/i);
  });

  it("parses RSS entries, normalizes dates and URLs, and skips out-of-domain entries", () => {
    const result = parseFeedXml(rssFixture, feed);

    expect(result.candidates).toEqual([
      {
        feedName: "EFSA News",
        publisher: "European Food Safety Authority",
        title: "Food safety & consumer notice",
        url: "https://www.efsa.europa.eu/en/news/notice",
        publishedAt: "2026-12-10T09:57:53.000Z",
      },
    ]);
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings.join(" ")).toMatch(/duplicate URL/i);
    expect(result.warnings.join(" ")).toMatch(/verified item host/i);
  });

  it("parses Atom entry links and publication timestamps", () => {
    const result = parseFeedXml(atomFixture, feed);

    expect(result.candidates).toMatchObject([
      {
        title: "EFSA study update",
        url: "https://www.efsa.europa.eu/en/news/study",
        publishedAt: "2026-12-09T12:00:00.000Z",
      },
    ]);
  });

  it("allows only explicitly configured item hosts", () => {
    const commissionFeed: FeedDefinition = {
      name: "European Commission Food Safety News",
      publisher: "European Commission",
      domain: "food.ec.europa.eu",
      itemDomains: ["food.ec.europa.eu", "ec.europa.eu"],
      url: "https://food.ec.europa.eu/node/2/rss_en",
      documentationUrl: "https://food.ec.europa.eu/food-safety-news_en",
      verifiedOn: "2026-12-11",
    };
    const xml = `<rss version="2.0"><channel>
      <item><title>Commission announcement</title><link>https://ec.europa.eu/commission/presscorner/detail/en/example</link><pubDate>Thu, 10 Dec 2026 10:00:00 +0000</pubDate></item>
      <item><title>Unverified item host</title><link>https://ec.europa.eu.evil.example/news</link><pubDate>Thu, 10 Dec 2026 10:00:00 +0000</pubDate></item>
    </channel></rss>`;

    expect(parseFeedConfiguration(configuration([commissionFeed]))).toEqual([commissionFeed]);
    const result = parseFeedXml(xml, commissionFeed);
    expect(result.candidates.map((candidate) => candidate.url)).toEqual([
      "https://ec.europa.eu/commission/presscorner/detail/en/example",
    ]);
    expect(result.warnings.join(" ")).toMatch(/verified item host/i);
  });

  it("rejects malformed XML and DTD entity declarations", () => {
    expect(() => parseFeedXml("<rss><channel>", feed)).toThrow(/Malformed XML/i);
    expect(() =>
      parseFeedXml('<!DOCTYPE rss [<!ENTITY x "unsafe">]><rss><channel /></rss>', feed),
    ).toThrow(/DOCTYPE declarations are not allowed/i);
  });

  it("keeps valid candidates when another feed returns an HTTP error", async () => {
    const unavailableFeed = {
      ...feed,
      name: "Unavailable EFSA Feed",
      url: "https://www.efsa.europa.eu/en/press/unavailable",
    };
    const fetcher = vi.fn<FeedFetch>(async (url) =>
      url === feed.url
        ? new Response(rssFixture, {
            headers: { "content-type": "application/rss+xml; charset=utf-8" },
          })
        : new Response("Forbidden", { status: 403 }),
    );

    const result = await collectFeedCandidates([feed, unavailableFeed], fetcher, {
      now: referenceDate,
    });

    expect(result.successfulFeeds).toBe(1);
    expect(result.failedFeeds).toBe(1);
    expect(result.candidates).toHaveLength(1);
    expect(result.warnings.join(" ")).toMatch(/Unavailable EFSA Feed.*HTTP 403/i);
  });

  it("keeps only candidates within the previous 30 days and rejects future dates", async () => {
    const xml = `<rss version="2.0"><channel>
      <item><title>Recent</title><link>https://www.efsa.europa.eu/en/news/recent</link><pubDate>Thu, 10 Dec 2026 10:00:00 +0000</pubDate></item>
      <item><title>Boundary</title><link>https://www.efsa.europa.eu/en/news/boundary</link><pubDate>Tue, 10 Nov 2026 12:00:00 +0000</pubDate></item>
      <item><title>Old</title><link>https://www.efsa.europa.eu/en/news/old</link><pubDate>Mon, 09 Nov 2026 12:00:00 +0000</pubDate></item>
      <item><title>Future</title><link>https://www.efsa.europa.eu/en/news/future</link><pubDate>Fri, 11 Dec 2026 10:00:00 +0000</pubDate></item>
    </channel></rss>`;
    const fetcher: FeedFetch = async () => xmlResponse(xml);

    const result = await collectFeedCandidates([feed], fetcher, { now: referenceDate });

    expect(result.candidates.map((candidate) => candidate.title)).toEqual(["Recent", "Boundary"]);
    expect(result.warnings.join(" ")).toMatch(/outside the 30-day window/i);
    expect(result.warnings.join(" ")).toMatch(/future-dated/i);
  });

  it("caps candidates at 12 overall and two per publisher", async () => {
    const feeds = Array.from({ length: 7 }, (_, feedIndex) => ({
      ...feed,
      name: `Feed ${feedIndex}`,
      publisher: `Publisher ${feedIndex}`,
      url: `https://www.efsa.europa.eu/en/press/rss/${feedIndex}`,
    }));
    const fetcher: FeedFetch = async (url) => {
      const feedIndex = Number(new URL(url).pathname.split("/").pop());
      const entryCount = feedIndex === 0 ? 3 : 2;
      const entries = Array.from(
        { length: entryCount },
        (_, entryIndex) => `<item>
          <title>Candidate ${feedIndex}-${entryIndex}</title>
          <link>https://www.efsa.europa.eu/en/news/candidate-${feedIndex}-${entryIndex}</link>
          <pubDate>Thu, 10 Dec 2026 10:00:00 +0000</pubDate>
        </item>`,
      ).join("");
      return xmlResponse(`<rss version="2.0"><channel>${entries}</channel></rss>`);
    };

    const result = await collectFeedCandidates(feeds, fetcher, { now: referenceDate });
    const publisherCounts = new Map<string, number>();
    for (const candidate of result.candidates) {
      publisherCounts.set(candidate.publisher, (publisherCounts.get(candidate.publisher) ?? 0) + 1);
    }

    expect(result.candidates).toHaveLength(12);
    expect([...publisherCounts.values()].every((count) => count <= 2)).toBe(true);
    expect(result.warnings.join(" ")).toMatch(/limit of 2 per publisher/i);
    expect(result.warnings.join(" ")).toMatch(/global limit of 12/i);
  });

  it("excludes previously covered sources before applying publisher limits", async () => {
    const entries = ["covered", "fresh-one", "fresh-two"]
      .map(
        (slug, index) => `<item>
        <title>News ${slug}</title>
        <link>https://www.efsa.europa.eu/en/news/${slug}</link>
        <pubDate>Thu, 10 Dec 2026 ${10 - index}:00:00 +0000</pubDate>
      </item>`,
      )
      .join("");
    const fetcher: FeedFetch = async () =>
      xmlResponse(`<rss version="2.0"><channel>${entries}</channel></rss>`);

    const result = await collectFeedCandidates([feed], fetcher, {
      now: referenceDate,
      publishedArticles: [
        {
          title: "Articolo precedente",
          sources: [
            {
              title: "Original source",
              url: "https://www.efsa.europa.eu/en/news/covered?utm_source=rss#details",
            },
          ],
        },
      ],
    });

    expect(result.candidates.map((candidate) => candidate.title)).toEqual([
      "News fresh-one",
      "News fresh-two",
    ]);
    expect(result.warnings.join(" ")).toMatch(/already covered/i);
  });

  it("excludes equivalent titles with different URLs", async () => {
    const result = await collectFeedCandidates([feed], async () => xmlResponse(rssFixture), {
      now: referenceDate,
      publishedArticles: [
        {
          title: "FOOD SAFETY: Consumer notice!",
          sources: [],
        },
      ],
    });

    expect(result.candidates).toEqual([]);
    expect(result.warnings.join(" ")).toMatch(/already covered/i);
  });

  it("rejects redirects outside the verified host", async () => {
    const fetcher: FeedFetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: "https://outside.example/feed.xml" },
      });

    const result = await collectFeedCandidates([feed], fetcher);

    expect(result.candidates).toEqual([]);
    expect(result.warnings.join(" ")).toMatch(/redirect left the verified HTTPS host/i);
  });

  it("enforces the feed response size limit", async () => {
    const fetcher: FeedFetch = async () =>
      new Response("x".repeat(MAX_FEED_BYTES + 1), {
        headers: {
          "content-length": String(MAX_FEED_BYTES + 1),
          "content-type": "application/rss+xml",
        },
      });

    const result = await collectFeedCandidates([feed], fetcher);

    expect(result.successfulFeeds).toBe(0);
    expect(result.warnings.join(" ")).toMatch(/exceeds the .*byte limit/i);
  });

  it("reports malformed response charsets", async () => {
    const invalidUtf8 = new Uint8Array([0x3c, 0x72, 0x73, 0x73, 0xff]);
    const fetcher: FeedFetch = async () =>
      new Response(invalidUtf8, {
        headers: { "content-type": "application/rss+xml; charset=utf-8" },
      });

    const result = await collectFeedCandidates([feed], fetcher);

    expect(result.successfulFeeds).toBe(0);
    expect(result.warnings.join(" ")).toMatch(/unable to decode feed response/i);
  });

  it("reports request timeouts with the feed identity", async () => {
    const fetcher: FeedFetch = async (_url, init) => {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
      throw new Error("Request timed out after 10 seconds.");
    };

    const result = await collectFeedCandidates([feed], fetcher);

    expect(result.failedFeeds).toBe(1);
    expect(result.warnings.join(" ")).toMatch(/EFSA News.*timed out/i);
  });
});
