import { mkdtemp, readFile, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { saveReviewedDraft } from "./draft-storage";
import { prepareReviewedDraft } from "./editorial-draft";

const candidate = {
  feedName: "Test feed",
  publisher: "Test publisher",
  title: "Synthetic source",
  url: "https://example.org/news",
  publishedAt: "2026-12-10T09:00:00.000Z",
};

const draft = prepareReviewedDraft(
  candidate,
  {
    title: "Qualita e sicurezza alimentare",
    excerpt: "Contenuto sintetico di test.",
    section: "etichette",
    tags: ["etichette"],
    bodyMarkdown: "Introduzione.\n\n## Cosa fare\n\nTest.\n\n## Cosa non sappiamo\n\nTest.",
  },
  { approved: true, findings: [] },
);

describe("draft storage", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "oltre-draft-"));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it("stores Markdown outside published articles without a publication date", async () => {
    const path = await saveReviewedDraft(draft, root);
    const parsed = matter(await readFile(path, "utf8"));

    expect(dirname(path)).toBe(join(root, "content", "drafts"));
    expect(parsed.data).toMatchObject({
      status: "pending-human-review",
      proposedSlug: "qualita-e-sicurezza-alimentare",
      sources: draft.sources,
    });
    expect(parsed.data).not.toHaveProperty("publishedAt");
    expect(parsed.content.trim()).toBe(draft.bodyMarkdown);
    expect(await readdir(join(root, "content"))).toEqual(["drafts"]);
  });

  it("does not overwrite a previously saved source", async () => {
    const path = await saveReviewedDraft(draft, root);
    const original = await readFile(path, "utf8");

    await expect(
      saveReviewedDraft({ ...draft, title: "Different title" }, root),
    ).rejects.toMatchObject({ code: "EEXIST" });

    expect(await readFile(path, "utf8")).toBe(original);
  });
});
