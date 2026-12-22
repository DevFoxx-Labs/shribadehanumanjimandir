import "server-only";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDb } from "@/lib/server/db";
import { brand } from "@/lib/site";
import { loadKey } from "@/server/auth/crypto";
import type { Db } from "@/server/db/client";
import { powKey } from "@/server/ramnaam/ramnaam";

/** Ram naam lekhan (Plan I): the switch, the database and the proof-of-work key, or a 404. */
export async function ramNaamContext(): Promise<{ db: Db; key: Buffer }> {
  await connection();
  if (!brand.features.ramNaam) notFound();
  const db = await getDb();
  if (!db) notFound();
  let key: Buffer;
  try {
    key = powKey(loadKey(process.env.AUTH_ENCRYPTION_KEY, process.env.AUTH_ENCRYPTION_KEY_PREVIOUS));
  } catch {
    notFound();
  }
  return { db, key };
}
