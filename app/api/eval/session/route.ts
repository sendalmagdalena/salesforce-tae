import { NextResponse } from "next/server";
import { readConfig } from "@/lib/config";
import { getServerDeps, NO_STORE } from "@/lib/server";
import { evalAvailable } from "@/lib/eval/guard";
import { EVAL_COOKIE, SESSION_SECONDS, createSessionValue, passphraseMatches } from "@/lib/eval/session";
import { clientIp, isAllowedOrigin, visitorId } from "@/lib/security/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const notFound = () => new NextResponse("Not found", { status: 404, headers: NO_STORE });

/** Sign in to the evaluation page. Five failed attempts per hour lock sign-in for that visitor. */
export async function POST(req: Request) {
  if (!evalAvailable()) return notFound();
  const config = readConfig();
  if (!isAllowedOrigin(req.headers.get("origin"), config.allowedOrigins, config.vercelHosts)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  }
  const { limiter } = getServerDeps(config);
  const visitor = visitorId(clientIp(req.headers), config.ipHashSalt || "eval");
  const hour = Math.floor(Date.now() / 3_600_000);
  const windows = [{ key: `${config.redisPrefix}evallock:${hour}:${visitor}`, limit: 5, ttlSec: 3600 }];
  try {
    if (await limiter.blocked(windows)) return NextResponse.json({ error: "locked" }, { status: 429, headers: NO_STORE });
  } catch {
    // Without the lockout store, sign-in is refused rather than left unprotected.
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }

  let passphrase = "";
  try {
    const body = (await req.json()) as { passphrase?: unknown };
    passphrase = typeof body.passphrase === "string" ? body.passphrase.slice(0, 200) : "";
  } catch {
    // treated as a failed attempt below
  }
  if (!passphraseMatches(passphrase, config.evalAdminToken)) {
    await limiter.count(windows);
    return NextResponse.json({ error: "invalid" }, { status: 401, headers: NO_STORE });
  }
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(EVAL_COOKIE, createSessionValue(Date.now(), config.evalSessionSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return res;
}

export async function DELETE() {
  if (!evalAvailable()) return notFound();
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(EVAL_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return res;
}
