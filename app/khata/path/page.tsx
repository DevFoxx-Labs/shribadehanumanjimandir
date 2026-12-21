import { KhataPathPage, pathMetadata } from "@/components/pages/khata";

export const metadata = pathMetadata("hi");

/** /khata/path: path sankalps on the account (Plan I, PRD PATH-04). */
export default function Page({ searchParams }: PageProps<"/khata/path">) {
  return <KhataPathPage locale="hi" searchParams={searchParams} />;
}
