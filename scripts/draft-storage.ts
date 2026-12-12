import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import matter from "gray-matter";
import type { prepareReviewedDraft } from "./editorial-draft";

type ReviewedDraft = ReturnType<typeof prepareReviewedDraft>;

export async function saveReviewedDraft(draft: ReviewedDraft, repositoryRoot = process.cwd()) {
  const source = draft.sources[0];

  if (draft.status !== "pending-human-review" || !source) {
    throw new Error("Only reviewed drafts with a source can be saved.");
  }

  const slug = draft.title
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

  const identifier = createHash("sha256").update(source.url).digest("hex").slice(0, 24);

  const directory = resolve(repositoryRoot, "content", "drafts");
  const filename = `${identifier}.md`;
  const path = resolve(directory, filename);

  const { bodyMarkdown, ...metadata } = draft;

  const markdown = matter.stringify(`${bodyMarkdown}\n`, {
    ...metadata,
    proposedSlug: slug || `articolo-${identifier}`,
  });

  await mkdir(directory, { recursive: true });
  await writeFile(path, markdown, {
    encoding: "utf8",
    flag: "wx",
  });

  return path;
}
