import { notFound } from "next/navigation";
import { UtsavPage, utsavMetadata } from "@/components/pages/utsav";
import { utsavBySlug, utsavList } from "@/content/temple/utsav";

export const ensureStatic = "navigation";

/** Every festival is prerendered; any other slug is a 404. */
export function generateStaticParams() {
  return utsavList.map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: PageProps<"/en/utsav/[slug]">) {
  const item = utsavBySlug((await params).slug);
  return item ? utsavMetadata("en", item) : {};
}

/** /en/utsav/[slug] — one festival. */
export default async function Page({ params }: PageProps<"/en/utsav/[slug]">) {
  const item = utsavBySlug((await params).slug);
  if (!item) notFound();
  return <UtsavPage locale="en" item={item} />;
}
