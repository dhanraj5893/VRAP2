import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";

const COOKIE = "vrap_session";
const SECRET = process.env.VRAP_SESSION_SECRET || "vrap-dev-secret-change-me";

export type Role = "admin" | "reviewer" | "approver" | "vendor" | "auditor";

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  vendorId: number | null;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
}

export async function setSession(userId: number) {
  const payload = JSON.stringify({ uid: userId, t: Date.now() });
  const token = Buffer.from(payload).toString("base64url") + "." + sign(payload);
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const [b64, sig] = raw.split(".");
  if (!b64 || !sig) return null;
  let payload: string;
  try {
    payload = Buffer.from(b64, "base64url").toString();
  } catch {
    return null;
  }
  const expected = Buffer.from(sign(payload), "hex");
  const supplied = Buffer.from(sig, "hex");
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;
  try {
    const { uid, t } = JSON.parse(payload) as { uid: number; t: number };
    if (!Number.isSafeInteger(uid) || !Number.isFinite(t) || t > Date.now() || Date.now() - t > 7 * 24 * 60 * 60 * 1000) return null;
    const user = await db.query.users.findFirst({ where: eq(users.id, uid) });
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: (user.role as Role) ?? "reviewer",
      vendorId: user.vendorId,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Fine-grained permission helper used by server actions. */
export function can(user: SessionUser, action: string): boolean {
  switch (action) {
    case "intake": // create/edit vendors, map services
      return user.role === "admin" || user.role === "reviewer";
    case "answer": // vendor rep fills questionnaires & evidence
      return user.role === "admin" || user.role === "vendor";
    case "review": // verify evidence, write rationale, submit for decision
      return user.role === "admin" || user.role === "reviewer";
    case "decide": // approve / conditionally approve / hold
      return user.role === "admin" || user.role === "approver";
    case "exceptionApprove":
      return user.role === "admin" || user.role === "approver";
    default:
      return true;
  }
}
