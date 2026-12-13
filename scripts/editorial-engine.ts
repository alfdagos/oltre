import { z } from "zod";
import type { FeedCandidate } from "./feed-collector";
import { prepareReviewedDraft, validateDraft } from "./editorial-draft";

type SourceMaterial = {
  candidate: FeedCandidate;
  text: string;
};

export type EditorialFocus = "prodotti-etichette" | "altri-temi";

type EditorialModel = {
  select: (
    sources: readonly SourceMaterial[],
    rules: string,
    focus?: EditorialFocus,
  ) => Promise<unknown>;
  write: (source: SourceMaterial, rules: string) => Promise<unknown>;
  review: (
    source: SourceMaterial,
    draft: ReturnType<typeof validateDraft>,
    rules: string,
    focus?: EditorialFocus,
  ) => Promise<unknown>;
};

const selectionSchema = z
  .object({
    selected_index: z.number().int().min(-1),
  })
  .strict();

export async function generateEditorialDraft(
  sources: readonly SourceMaterial[],
  rules: string,
  model: EditorialModel,
  focus?: EditorialFocus,
) {
  if (!rules.trim()) throw new Error("Editorial rules are required.");

  const remaining = sources.filter((source) => source.text.trim().length > 0);
  const failures: string[] = [];

  while (remaining.length > 0) {
    const selection = selectionSchema.parse(await model.select(remaining, rules, focus));

    if (selection.selected_index === -1) {
      return { draft: null, failures };
    }

    const source = remaining[selection.selected_index];
    if (!source) throw new Error("Invalid editorial selection.");

    remaining.splice(selection.selected_index, 1);

    try {
      const draft = validateDraft(await model.write(source, rules));
      const review = await model.review(source, draft, rules, focus);

      return {
        draft: prepareReviewedDraft(source.candidate, draft, review),
        failures,
      };
    } catch (error) {
      failures.push(
        `${source.candidate.url}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return { draft: null, failures };
}
