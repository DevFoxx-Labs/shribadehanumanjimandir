import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading, AdminScreen, Empty, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { listSevasForStaff } from "@/server/seva/catalog";

export const metadata = { title: "सेवाएँ · Sevas" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/** All sevas (published or not) with their live packages (Plan E1). */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("seva.manage")) return <NotAllowed />;
  const rows = await listSevasForStaff(s.ctx.db);
  return (
    <AdminScreen title="सेवाएँ · Sevas">
      <Link href="/admin/seva/new" className="inline-flex min-h-12 w-fit items-center rounded-full bg-sindoor px-5 font-semibold text-white">
        नई सेवा · New seva
      </Link>
      <Panel>
        {rows.length ? (
          <ul className="grid gap-3">
            {rows.map(({ seva, packages }) => (
              <li key={seva.id}>
                <Link href={`/admin/seva/${seva.id}`} className="block rounded-xl border border-rd-line p-3 hover:border-gold">
                  <span className="block font-head text-[18px] font-bold text-maroon">
                    {seva.titleHi} · {seva.titleEn}
                  </span>
                  <span className="block text-[14px] text-rd-ink-2">
                    {seva.published ? "प्रकाशित · Published" : "अप्रकाशित · Not published"} · {packages.length} पैकेज ·{" "}
                    {packages.map((p) => formatPaise(p.pricePaise, "hi")).join(", ") || "—"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>अभी कोई सेवा नहीं। मंदिर की पुष्टि वाली सूची से जोड़ें · No sevas yet. Add them from the temple&apos;s confirmed list.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
