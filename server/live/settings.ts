/**
 * The live darshan stream (PRD DARSHAN-12, Plan H5). Owner decision 2026-12-20: YouTube, shown
 * from youtube-nocookie.com only after the devotee taps play. Staff store an ID, never a URL:
 * an 11-character video ID or a "UC…" channel ID (whose current live stream plays). The page
 * builds the embed URL itself, so nothing typed into the admin can point the frame elsewhere.
 */
import { eq } from "drizzle-orm";
import { recordAudit, type Actor } from "../audit.ts";
import { assertCan } from "../authz.ts";
import type { Db } from "../db/client.ts";
import { liveSettings } from "../db/schema.ts";
import { InputError } from "../services/operations.ts";

export const liveTag = "live";
const VIDEO_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_RE = /^UC[A-Za-z0-9_-]{22}$/;
type Meta = { ipMasked: string | null; now: Date };
export type LiveSource = { kind: "video" | "channel"; id: string } | null;

/**
 * Accepts an ID, or a youtube.com / youtu.be link that staff copied, and keeps only the ID.
 * Anything else is refused (never stored as a URL).
 */
export function parseYoutubeId(raw: unknown): LiveSource {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s) return null;
  if (CHANNEL_RE.test(s)) return { kind: "channel", id: s };
  if (VIDEO_RE.test(s)) return { kind: "video", id: s };
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    throw new InputError("youtube", "an 11-character video ID, a UC… channel ID or a YouTube link");
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  if (url.protocol !== "https:" || !["youtube.com", "youtu.be"].includes(host)) throw new InputError("youtube", "only youtube.com or youtu.be links");
  const parts = url.pathname.split("/").filter(Boolean);
  const candidate = host === "youtu.be" ? parts[0] : parts[0] === "watch" ? url.searchParams.get("v") : parts[0] === "live" || parts[0] === "embed" ? parts[1] : parts[0] === "channel" ? parts[1] : null;
  if (candidate && CHANNEL_RE.test(candidate)) return { kind: "channel", id: candidate };
  if (candidate && VIDEO_RE.test(candidate)) return { kind: "video", id: candidate };
  throw new InputError("youtube", "no video or channel ID in that link");
}

/** The embed address, built here from a validated ID only. */
export function embedUrl(src: NonNullable<LiveSource>): string {
  const base = "https://www.youtube-nocookie.com/embed/";
  return src.kind === "video" ? `${base}${src.id}?autoplay=1&rel=0&modestbranding=1` : `${base}live_stream?channel=${src.id}&autoplay=1&rel=0`;
}

const note = (v: unknown, field: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > 200) throw new InputError(field, "at most 200 characters");
  return s || null;
};

export async function saveLive(db: Db, actor: Actor, input: { youtube?: unknown; noteHi?: unknown; noteEn?: unknown }, meta: Meta) {
  assertCan(actor.role, "live.manage");
  const src = parseYoutubeId(input.youtube);
  const values = { kind: src?.kind ?? null, youtubeId: src?.id ?? null, noteHi: note(input.noteHi, "noteHi"), noteEn: note(input.noteEn, "noteEn"), updatedBy: actor.id, updatedAt: meta.now };
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(liveSettings).where(eq(liveSettings.id, 1)).limit(1);
    await tx.insert(liveSettings).values({ id: 1, ...values }).onConflictDoUpdate({ target: liveSettings.id, set: values });
    await recordAudit(tx, { actor, action: "live.update", entity: "live", entityId: "1", before: before ? { kind: before.kind, youtubeId: before.youtubeId } : null, after: { kind: values.kind, youtubeId: values.youtubeId }, ipMasked: meta.ipMasked });
  });
  return { tags: [liveTag] };
}

export async function getLive(db: Db) {
  const [row] = await db.select().from(liveSettings).where(eq(liveSettings.id, 1)).limit(1);
  return {
    source: row?.kind && row.youtubeId ? ({ kind: row.kind, id: row.youtubeId } as NonNullable<LiveSource>) : null,
    note: row?.noteHi || row?.noteEn ? { hi: row.noteHi ?? row.noteEn ?? "", en: row.noteEn ?? row.noteHi ?? "" } : null,
    /** As staff typed them (the admin form), without the cross-language fallback. */
    raw: { noteHi: row?.noteHi ?? "", noteEn: row?.noteEn ?? "" },
  };
}
