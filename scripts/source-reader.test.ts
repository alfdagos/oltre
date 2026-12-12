import { describe, expect, it, vi } from "vitest";
import { readSourceMaterial } from "./source-reader";
import {
  MAX_FEED_BYTES,
  type FeedDefinition,
  type FeedCandidate,
  type FeedFetch,
} from "./feed-collector";

const feed: FeedDefinition = {
  name: "Test feed",
  publisher: "Test publisher",
  domain: "example.org",
  url: "https://example.org/rss",
  documentationUrl: "https://example.org/docs",
  verifiedOn: "2026-12-10",
};

const candidate: FeedCandidate = {
  feedName: feed.name,
  publisher: feed.publisher,
  title: "Synthetic source",
  url: "https://example.org/news",
  publishedAt: "2026-12-10T09:00:00.000Z",
};

const text = "Synthetic editorial material for testing. ".repeat(15).trim();

function htmlResponse(html: string) {
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

describe("source reader", () => {
  it("extracts article text without navigation or scripts", async () => {
    const result = await readSourceMaterial(candidate, feed, async () =>
      htmlResponse(
        `<main><nav>Navigation</nav><article><p>${text}</p><script>Unsafe script</script></article></main>`,
      ),
    );

    expect(result).toEqual({ candidate, text });
  });

  it("rejects unauthorized hosts before making a request", async () => {
    const fetcher = vi.fn<FeedFetch>();

    await expect(
      readSourceMaterial({ ...candidate, url: "https://outside.example/news" }, feed, fetcher),
    ).rejects.toThrow(/authorized HTTPS hosts/);

    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not follow redirects to unauthorized hosts", async () => {
    const fetcher = vi.fn<FeedFetch>(
      async () =>
        new Response(null, {
          status: 302,
          headers: { location: "https://outside.example/news" },
        }),
    );

    await expect(readSourceMaterial(candidate, feed, fetcher)).rejects.toThrow(
      /authorized HTTPS hosts/,
    );

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("accepts redirects within the authorized host", async () => {
    const fetcher = vi
      .fn<FeedFetch>()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "/updated-news" },
        }),
      )
      .mockResolvedValueOnce(htmlResponse(`<article>${text}</article>`));

    expect(await readSourceMaterial(candidate, feed, fetcher)).toEqual({
      candidate,
      text,
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("rejects blocked sources without retrying", async () => {
    const fetcher = vi.fn<FeedFetch>(async () => new Response("Forbidden", { status: 403 }));

    await expect(readSourceMaterial(candidate, feed, fetcher)).rejects.toThrow(/HTTP 403/);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects non-HTML responses", async () => {
    await expect(
      readSourceMaterial(
        candidate,
        feed,
        async () =>
          new Response("{}", {
            headers: { "content-type": "application/json" },
          }),
      ),
    ).rejects.toThrow(/Unsupported source content type/);
  });

  it("enforces the response size limit without relying on headers", async () => {
    await expect(
      readSourceMaterial(candidate, feed, async () => htmlResponse("x".repeat(MAX_FEED_BYTES + 1))),
    ).rejects.toThrow(/size limit/);
  });

  it("rejects insufficient source material", async () => {
    await expect(
      readSourceMaterial(candidate, feed, async () =>
        htmlResponse("<article>Short text</article>"),
      ),
    ).rejects.toThrow(/Insufficient source material/);
  });

  it("rejects pages without identifiable editorial content", async () => {
    await expect(
      readSourceMaterial(candidate, feed, async () => htmlResponse(`<div>${text}</div>`)),
    ).rejects.toThrow(/No identifiable source article/);
  });
});
