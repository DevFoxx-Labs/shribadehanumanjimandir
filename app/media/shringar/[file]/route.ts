import { getDb } from "@/lib/server/db";
import { getObject } from "@/lib/server/storage";
import { isShringarLive } from "@/server/services/operations";

/**
 * Serves a published shringar photo from private storage under our own origin (no
 * third-party resource on public pages). Only `<key>-<width>.webp` of a live (not withdrawn)
 * photo; anything else is a 404. Cached for an hour so a withdrawal takes effect quickly.
 */
export async function GET(_req: Request, ctx: RouteContext<"/media/shringar/[file]">) {
  const { file } = await ctx.params;
  const m = /^([A-Za-z0-9_-]{16,64})-(600|1200)\.webp$/.exec(file);
  const db = m ? await getDb() : null;
  if (!m || !db || !(await isShringarLive(db, `shringar/${m[1]}`))) return new Response("Not found", { status: 404 });
  const obj = await getObject(`shringar/${file}`);
  if (!obj?.body) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'",
    },
  });
}
