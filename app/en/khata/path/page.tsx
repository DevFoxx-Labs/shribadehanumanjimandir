import { KhataPathPage, pathMetadata } from "@/components/pages/khata";

export const metadata = pathMetadata("en");

/** /en/khata/path: path sankalps on the account (Plan I, PRD PATH-04). */
export default function Page({ searchParams }: PageProps<"/en/khata/path">) {
  return <KhataPathPage locale="en" searchParams={searchParams} />;
}
