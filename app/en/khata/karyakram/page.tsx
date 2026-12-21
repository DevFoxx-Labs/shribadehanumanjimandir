import { KhataKaryakramPage, myKaryakramMetadata } from "@/components/pages/karyakram";

export const metadata = myKaryakramMetadata("en");

/** /khata/karyakram: the devotee's event sign-ups (Plan I batch 2). */
export default function Page() {
  return <KhataKaryakramPage locale="en" />;
}
