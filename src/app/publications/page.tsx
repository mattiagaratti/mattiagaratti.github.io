import type { Metadata } from "next";
import { highlightAuthor, publicationsByYear, site } from "@/lib/content";
import { PageBody, PageHero } from "@/components/PageHero";
import { PublicationList } from "@/components/PublicationList";

export const metadata: Metadata = {
  title: "Publications",
  description: "Papers and preprints by Mattia Garatti on optimal transport and the Schrödinger problem, with abstracts, full texts and BibTeX citations.",
  alternates: { canonical: "/publications" },
};

export default function PublicationsPage() {
  return (
    <>
      <PageHero
        title="Publications"
        subtitle="Papers and preprints. Click on a title for more information."
        photo={site.backgrounds.publications}
      />
      <PageBody wide>
        <PublicationList groups={publicationsByYear()} highlight={highlightAuthor} />
      </PageBody>
    </>
  );
}
