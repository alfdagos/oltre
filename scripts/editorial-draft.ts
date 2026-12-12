import { z } from "zod";
import { sectionSlugs } from "../src/lib/sections";
import type { FeedCandidate } from "./feed-collector";

const draftSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    excerpt: z.string().trim().min(1).max(400),
    section: z.enum(sectionSlugs),
    tags: z.array(z.string().trim().min(1).max(80)).min(1).max(8),
    bodyMarkdown: z.string().trim().min(1).max(30000),
  })
  .strict()
  .superRefine(({ bodyMarkdown }, context) => {
    for (const heading of ["Cosa fare", "Cosa non sappiamo"]) {
      if (!bodyMarkdown.split(/\r?\n/).some((line) => line.trim() === `## ${heading}`)) {
        context.addIssue({
          code: "custom",
          path: ["bodyMarkdown"],
          message: `Missing required section: ${heading}`,
        });
      }
    }

    if (/https?:\/\/|www\.|<[^>]+>|\]\s*\(/i.test(bodyMarkdown)) {
      context.addIssue({
        code: "custom",
        path: ["bodyMarkdown"],
        message: "Links and raw HTML are not allowed in draft bodies.",
      });
    }
  });

const reviewSchema = z
  .object({
    approved: z.boolean(),
    findings: z.array(z.string().trim().min(1)),
  })
  .strict();

export function validateDraft(value: unknown) {
  return draftSchema.parse(value);
}

export function prepareReviewedDraft(candidate: FeedCandidate, draft: unknown, review: unknown) {
  const validatedDraft = validateDraft(draft);
  const validatedReview = reviewSchema.parse(review);

  if (!validatedReview.approved || validatedReview.findings.length > 0) {
    throw new Error("Editorial review rejected the draft.");
  }

  return {
    ...validatedDraft,
    status: "pending-human-review" as const,
    sources: [
      {
        title: candidate.title,
        url: candidate.url,
        publisher: candidate.publisher,
        date: new Date(candidate.publishedAt).toISOString().slice(0, 10),
      },
    ],
  };
}
