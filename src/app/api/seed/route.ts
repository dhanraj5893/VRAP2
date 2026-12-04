import { NextResponse } from "next/server";
import { reseedDatabase, usePgliteForVercel } from "@/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!usePgliteForVercel) {
    const token = process.env.SEED_TOKEN;
    const auth = request.headers.get("authorization") ?? "";
    if (!token || auth !== `Bearer ${token}`) {
      return NextResponse.json(
        { error: "Unauthorized: valid SEED_TOKEN bearer header required in PostgreSQL mode." },
        { status: 401 },
      );
    }
  }

  try {
    await reseedDatabase();
    return NextResponse.json({ ok: true, message: "Database reseeded." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
