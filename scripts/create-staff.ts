/**
 * Creates a staff account from the command line: the only way to make the FIRST admin (there
 * is no sign-up page and no default account). Run:
 *   node scripts/create-staff.ts <email> "<name>" <role>
 * then type the temporary password (at least 12 characters) and press Enter. The password is
 * read from stdin, never from the command line (shell history). The account must set up 2FA at
 * its first sign-in. Recorded in the audit log as staff.created_by_cli.
 */
import { createInterface } from "node:readline/promises";
import { createStaff } from "../server/auth/login.ts";
import { describeDatabase, openDb } from "../server/db/client.ts";

const [email, name, role] = process.argv.slice(2);
if (!email || !name || !role) {
  console.error('Usage: node scripts/create-staff.ts <email> "<name>" <role>');
  process.exit(1);
}
console.log(`Target: ${describeDatabase(process.env.DATABASE_URL)}`);
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: false });
const password = (await rl.question("Temporary password: ")).trim();
rl.close();
const handle = await openDb(process.env.DATABASE_URL ?? "", { production: false });
try {
  const { id } = await createStaff(handle.db, null, { email, name, role, password }, { ipMasked: null, userAgent: "cli", now: new Date() });
  console.log(`Created ${role} account ${id}. 2FA set-up happens at the first sign-in.`);
} catch (error) {
  console.error(`Not created: ${(error as Error).message.split("\n")[0].slice(0, 120)}`);
  process.exitCode = 1;
} finally {
  await handle.close();
}
