/**
 * Server-side gate for every evaluation route.
 * - EVAL_ENABLED must be "true", otherwise the caller returns 404 (the feature does not exist).
 * - A valid signed session cookie is required for everything except signing in.
 */
import { readConfig } from "../config";
import { EVAL_COOKIE, readCookie, verifySessionValue } from "./session";

export function evalAvailable() {
  const c = readConfig();
  return c.evalEnabled && c.evalAdminToken.length >= 24 && c.evalSessionSecret.length >= 24;
}

export function evalSignedIn(req: Request): boolean {
  const c = readConfig();
  return verifySessionValue(readCookie(req.headers.get("cookie"), EVAL_COOKIE), Date.now(), c.evalSessionSecret);
}
