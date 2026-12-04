import { db, ensureDb, usePgliteForVercel } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDb();
    await db.execute(sql`select 1`);
    return Response.json({
      ok: true,
      backend: usePgliteForVercel ? "pglite" : "postgres",
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : "Database error" },
      { status: 500 },
    );
  }
}
