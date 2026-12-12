import { createFileRoute } from "@tanstack/react-router";
import { InformationPage } from "@/components/editorial/InformationPage";
import { informationPages } from "@/lib/information";
import { informationPageSeo } from "@/lib/seo";

const page = informationPages.find((item) => item.slug === "correzioni-e-replica")!;

export const Route = createFileRoute("/correzioni-e-replica")({
  head: () => informationPageSeo(page),
  component: () => <InformationPage page={page} />,
});
