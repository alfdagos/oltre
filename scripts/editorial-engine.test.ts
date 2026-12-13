import { describe, expect, it, vi } from "vitest";
import { generateEditorialDraft } from "./editorial-engine";

const sources = ["first", "second"].map((name) => ({
  candidate: {
    feedName: "Test feed",
    publisher: "Test publisher",
    title: `Synthetic source ${name}`,
    url: `https://example.org/${name}`,
    publishedAt: "2026-12-10T09:00:00.000Z",
  },
  text: `Synthetic material ${name}`,
}));

const draft = {
  title: "Bozza sintetica",
  excerpt: "Contenuto dimostrativo.",
  section: "etichette",
  tags: ["etichette"],
  bodyMarkdown: "Introduzione.\n\n## Cosa fare\n\nTest.\n\n## Cosa non sappiamo\n\nTest.",
};

const rules = "Use only documented facts.";

function createModel() {
  return {
    select: vi.fn(async () => ({ selected_index: 0 })),
    write: vi.fn(async () => draft),
    review: vi.fn(async () => ({ approved: true, findings: [] as string[] })),
  };
}

describe("editorial engine", () => {
  it("returns an independently reviewed draft pending human approval", async () => {
    const model = createModel();
    const result = await generateEditorialDraft(sources, rules, model);

    expect(result.draft?.status).toBe("pending-human-review");
    expect(result.draft?.sources[0]?.url).toBe(sources[0]?.candidate.url);
    expect(result.failures).toEqual([]);
    expect(model.review).toHaveBeenCalledWith(sources[0], draft, rules, undefined);
  });

  it("passes the required editorial focus to selection and independent review", async () => {
    const model = createModel();

    const result = await generateEditorialDraft(
      sources,
      rules,
      model,
      "prodotti-etichette",
    );

    expect(result.draft?.status).toBe("pending-human-review");
    expect(model.select).toHaveBeenCalledWith(
      expect.arrayContaining([sources[1]]),
      rules,
      "prodotti-etichette",
    );
    expect(model.review).toHaveBeenCalledWith(
      sources[0],
      draft,
      rules,
      "prodotti-etichette",
    );
  });

  it("tries another source when the first review rejects the draft", async () => {
    const model = createModel();
    model.review.mockResolvedValueOnce({
      approved: false,
      findings: ["Unsupported claim"],
    });

    const result = await generateEditorialDraft(sources, rules, model);

    expect(result.failures).toHaveLength(1);
    expect(result.draft?.sources[0]?.url).toBe(sources[1]?.candidate.url);
    expect(model.write).toHaveBeenCalledTimes(2);
  });

  it("returns no draft when every review fails", async () => {
    const model = createModel();
    model.review.mockResolvedValue({
      approved: false,
      findings: ["Unsupported claim"],
    });

    const result = await generateEditorialDraft(sources, rules, model);

    expect(result.draft).toBeNull();
    expect(result.failures).toHaveLength(2);
  });

  it("does not generate content when no source is suitable", async () => {
    const model = createModel();
    model.select.mockResolvedValue({ selected_index: -1 });

    expect(await generateEditorialDraft(sources, rules, model)).toEqual({
      draft: null,
      failures: [],
    });
    expect(model.write).not.toHaveBeenCalled();
    expect(model.review).not.toHaveBeenCalled();
  });

  it("rejects selections outside the candidate list", async () => {
    const model = createModel();
    model.select.mockResolvedValue({ selected_index: 99 });

    await expect(generateEditorialDraft(sources, rules, model)).rejects.toThrow(
      /Invalid editorial selection/,
    );

    expect(model.write).not.toHaveBeenCalled();
  });

  it("does not send empty source material to the model", async () => {
    const model = createModel();

    const result = await generateEditorialDraft(
      sources.map((source) => ({ ...source, text: " " })),
      rules,
      model,
    );

    expect(result.draft).toBeNull();
    expect(model.select).not.toHaveBeenCalled();
  });
});
