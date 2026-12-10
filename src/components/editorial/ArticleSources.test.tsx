import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ArticleSources } from "./ArticleSources";

describe("ArticleSources", () => {
  it("renders a source link with publisher and original publication date", () => {
    render(
      <ArticleSources
        sources={[
          {
            title: "Regolamento (CE) n. 1924/2006",
            url: "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/ita",
            publisher: "Parlamento europeo e Consiglio dell’Unione europea",
            date: "2006-12-30",
          },
        ]}
      />,
    );

    const link = screen.getByRole("link", { name: "Regolamento (CE) n. 1924/2006" });
    expect(link).toHaveAttribute("href", "https://eur-lex.europa.eu/eli/reg/2006/1924/oj/ita");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByText(/Parlamento europeo e Consiglio dell’Unione europea/)).toBeVisible();
    expect(screen.getByText("30 dic 2006")).toBeVisible();
  });
});
