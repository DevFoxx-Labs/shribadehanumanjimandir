import { notFound } from "next/navigation";
import { PathTextPage, pathTextMetadata } from "@/components/pages/path";
import { pathBySlug, pathTexts } from "@/content/path";

export const ensureStatic = "navigation";

/** Every published text is prerendered; any other slug is a 404 (no request-time rendering of content). */
export function generateStaticParams() {
  return pathTexts.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/path/[slug]">) {
  const text = pathBySlug((await params).slug);
  return text ? pathTextMetadata("hi", text) : {};
}

/** /path/[slug] — one recitation text. */
export default async function Page({ params }: PageProps<"/path/[slug]">) {
  const text = pathBySlug((await params).slug);
  if (!text) notFound();
  return <PathTextPage locale="hi" text={text} />;
}
