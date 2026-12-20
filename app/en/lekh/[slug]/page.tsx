import { notFound } from "next/navigation";
import { LekhPage, lekhMetadata } from "@/components/pages/lekh";
import { articleBySlug, articles } from "@/content/lekh";

export const ensureStatic = "navigation";

/** Every article is prerendered; any other slug is a 404. */
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: PageProps<"/en/lekh/[slug]">) {
  const a = articleBySlug((await params).slug);
  return a ? lekhMetadata("en", a) : {};
}

/** /en/lekh/[slug] — one article. */
export default async function Page({ params }: PageProps<"/en/lekh/[slug]">) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  return <LekhPage locale="en" article={a} />;
}
