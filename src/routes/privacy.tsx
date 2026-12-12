import { createFileRoute } from "@tanstack/react-router";
import { InformationPage } from "@/components/editorial/InformationPage";
import { informationPages } from "@/lib/information";
import { informationPageSeo } from "@/lib/seo";

const page = informationPages.find((item) => item.slug === "privacy")!;

export const Route = createFileRoute("/privacy")({
  head: () => informationPageSeo(page),
  component: () => <InformationPage page={page} />,
});
