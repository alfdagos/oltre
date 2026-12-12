import { describe, expect, it, vi } from "vitest";
import { createOpenRouterModel } from "./openrouter-model";

const env = {
  OPENROUTER_API_KEY: "synthetic-test-key",
  OPENROUTER_MODEL: "test/model",
};

const source = {
  candidate: {
    feedName: "Test feed",
    publisher: "Test publisher",
    title: "Synthetic source",
    url: "https://example.org/news",
    publishedAt: "2026-12-10T09:00:00.000Z",
  },
  text: "Synthetic material",
};

function response(content: string, finishReason = "stop") {
  return Response.json({
    choices: [
      {
        finish_reason: finishReason,
        message: { content },
      },
    ],
  });
}

describe("OpenRouter editorial model", () => {
  it("requires configured credentials and model", () => {
    expect(() => createOpenRouterModel({})).toThrow(/OPENROUTER_API_KEY/);
    expect(() =>
      createOpenRouterModel({
        OPENROUTER_API_KEY: "test",
      }),
    ).toThrow(/OPENROUTER_MODEL/);
  });

  it("uses the configured model and separates instructions from source data", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => response('{"selected_index":0}'));

    const model = createOpenRouterModel(env, fetcher);

    expect(await model.select([source], "Editorial rules")).toEqual({
      selected_index: 0,
    });

    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(init?.redirect).toBe("error");
    expect(init?.headers).toMatchObject({
      Authorization: "Bearer synthetic-test-key",
    });

    const body = JSON.parse(String(init?.body));

    expect(body.model).toBe(env.OPENROUTER_MODEL);
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[1].role).toBe("user");
    expect(body.messages[0].content).toContain("leggere e confrontare etichette");
    expect(body.messages[0].content).toContain("Non forzare confronti");
    expect(JSON.parse(body.messages[1].content)).toEqual([{ index: 0, ...source }]);
  });

  it("instructs the writer and reviewer not to invent product comparisons", async () => {
    const fetcher = vi.fn<typeof fetch>(async () =>
      response(
        JSON.stringify({
          title: "Test",
          excerpt: "Test",
          section: "etichette",
          tags: ["test"],
          bodyMarkdown: "Test",
        }),
      ),
    );
    const model = createOpenRouterModel(env, fetcher);

    await model.write(source, "Editorial rules");
    const writeBody = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body));
    expect(writeBody.messages[0].content).toContain("dati verificati e comparabili");
    expect(writeBody.messages[0].content).toContain("Non dichiarare un prodotto più sano");

    fetcher.mockImplementationOnce(async () =>
      response(JSON.stringify({ approved: true, findings: [] })),
    );
    await model.review(
      source,
      {
        title: "Test",
        excerpt: "Test",
        section: "etichette",
        tags: ["test"],
        bodyMarkdown: "Test",
      },
      "Editorial rules",
    );
    const reviewBody = JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body));
    expect(reviewBody.messages[0].content).toContain("Respingi confronti tra prodotti");
  });

  it("rejects HTTP failures without exposing provider response details", async () => {
    const fetcher = vi.fn<typeof fetch>(
      async () => new Response("Sensitive provider response", { status: 401 }),
    );

    const model = createOpenRouterModel(env, fetcher);

    await expect(model.select([source], "Rules")).rejects.toThrow(
      "OpenRouter request failed: HTTP 401.",
    );
  });

  it("rejects incomplete responses", async () => {
    const model = createOpenRouterModel(env, async () =>
      response('{"selected_index":0}', "length"),
    );

    await expect(model.select([source], "Rules")).rejects.toThrow(/Invalid or incomplete/);
  });

  it("rejects malformed JSON returned by the model", async () => {
    const model = createOpenRouterModel(env, async () => response("not JSON"));

    await expect(model.select([source], "Rules")).rejects.toThrow(/invalid JSON/);
  });
});
