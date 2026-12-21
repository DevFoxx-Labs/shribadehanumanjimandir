import { KhataHubPage, khataMetadata } from "@/components/pages/khata";

export const metadata = khataMetadata("en");

/** /en/khata: overview, "again" shortcuts and sign-in (Plan H1). */
export default function Page({ searchParams }: PageProps<"/en/khata">) {
  return <KhataHubPage locale="en" searchParams={searchParams} />;
}
