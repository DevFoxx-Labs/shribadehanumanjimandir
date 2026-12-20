import { facts } from "@/content/facts";
import { utsavBySlug, utsavIcs, utsavList, utsavUpdated, withConfirmedDate } from "@/content/temple/utsav";
import { getUtsavDates } from "@/lib/data/public";
import { localePath } from "@/lib/i18n";
import { buildIcs } from "@/lib/ics";
import { absUrl } from "@/lib/seo";
import { brand } from "@/lib/site";

/**
 * Every festival is a known path; only one with a confirmed date (repo or staff, Plan C5) or a
 * weekly recurrence gets a file, the others answer 404. Refreshed by the `utsav` cache tag.
 */
export function generateStaticParams() {
  return utsavList.map((u) => ({ slug: u.slug }));
}

/** /utsav/[slug]/calendar.ics — "Add to calendar" (PRD UTSAV-11): built here, no third party. */
export async function GET(_request: Request, { params }: RouteContext<"/utsav/[slug]/calendar.ics">) {
  const { slug } = await params;
  const found = utsavBySlug(slug);
  const u = found ? withConfirmedDate(found, await getUtsavDates()) : undefined;
  const event = u ? utsavIcs(u, absUrl(localePath("hi", `/utsav/${u.slug}`)), `${brand.name.hi}, ${facts.area.hi}`) : null;
  if (!u || !event) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(buildIcs(event, utsavUpdated), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${u.slug}.ics"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
