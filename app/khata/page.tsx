import { KhataHubPage, khataMetadata } from "@/components/pages/khata";

export const metadata = khataMetadata("hi");

/** /khata: overview, "again" shortcuts and sign-in (Plan H1). */
export default function Page({ searchParams }: PageProps<"/khata">) {
  return <KhataHubPage locale="hi" searchParams={searchParams} />;
}
