import { describe, expect, it } from "vitest";
import { prepareReviewedDraft, validateDraft } from "./editorial-draft";
import type { FeedCandidate } from "./feed-collector";

const candidate: FeedCandidate = {
  feedName: "Test feed",
  publisher: "Test publisher",
  title: "Synthetic source",
  url: "https://example.org/news",
  publishedAt: "2026-12-10T09:00:00.000Z",
};

const draft = {
  title: "Bozza di test",
  excerpt: "Contenuto sintetico per la validazione.",
  section: "etichette",
  tags: ["etichette"],
  bodyMarkdown: "Introduzione.\n\n## Cosa fare\n\nTest.\n\n## Cosa non sappiamo\n\nTest.",
};

describe("editorial draft validation", () => {
  it("prepares an approved draft without publishing it", () => {
    expect(
      prepareReviewedDraft(candidate, draft, {
        approved: true,
        findings: [],
      }),
    ).toEqual({
      ...draft,
      status: "pending-human-review",
      sources: [
        {
          title: candidate.title,
          url: candidate.url,
          publisher: candidate.publisher,
          date: "2026-12-10",
        },
      ],
    });
  });

  it.each([
    { approved: false, findings: [] },
    { approved: true, findings: ["Unsupported claim"] },
    { approved: "true", findings: [] },
  ])("rejects an unsuccessful or invalid review", (review) => {
    expect(() => prepareReviewedDraft(candidate, draft, review)).toThrow();
  });

  it.each([
    { section: "unknown" },
    { tags: [] },
    { bodyMarkdown: "Missing required sections" },
    { bodyMarkdown: `${draft.bodyMarkdown}\nhttps://example.org` },
    { bodyMarkdown: `${draft.bodyMarkdown}\n<script>alert(1)</script>` },
    { sources: [{ url: "https://example.org/invented" }] },
    { publishedAt: "2026-12-11" },
  ])("rejects invalid or unauthorized draft fields", (changes) => {
    expect(() => validateDraft({ ...draft, ...changes })).toThrow();
  });
});
