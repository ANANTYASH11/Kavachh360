import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSession } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const user = await getSession();
  await clearSessionCookie();

  if (user) {
    await recordAuditLog({
      actorId: user.id,
      action: "USER_LOGOUT",
      entityType: "User",
      entityId: user.id,
      ipAddress: req.headers.get("x-forwarded-for") ?? null,
    });
  }

  return NextResponse.json({ ok: true });
}
