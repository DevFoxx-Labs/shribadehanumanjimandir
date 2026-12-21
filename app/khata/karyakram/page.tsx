import { KhataKaryakramPage, myKaryakramMetadata } from "@/components/pages/karyakram";

export const metadata = myKaryakramMetadata("hi");

/** /khata/karyakram: the devotee's event sign-ups (Plan I batch 2). */
export default function Page() {
  return <KhataKaryakramPage locale="hi" />;
}
