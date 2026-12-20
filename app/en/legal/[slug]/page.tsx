import { notFound } from "next/navigation";
import { LegalPage, legalMetadata } from "@/components/pages/legal";
import { legalBySlug, legalDocs } from "@/content/legal";

export const ensureStatic = "navigation";

/** Every notice is prerendered; any other slug is a 404. */
export function generateStaticParams() {
  return legalDocs.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/en/legal/[slug]">) {
  const d = legalBySlug((await params).slug);
  return d ? legalMetadata("en", d) : {};
}

/** /en/legal/[slug] — one notice. */
export default async function Page({ params }: PageProps<"/en/legal/[slug]">) {
  const d = legalBySlug((await params).slug);
  if (!d) notFound();
  return <LegalPage locale="en" doc={d} />;
}
