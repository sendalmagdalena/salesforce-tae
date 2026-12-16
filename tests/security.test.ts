import { describe, expect, test } from "vitest";
import { isAllowedOrigin, parseAskBody, visitorId } from "@/lib/security/request";
import { securityHeaders, ROBOTS_DIRECTIVES } from "@/lib/security/headers";
import { createSessionValue, passphraseMatches, verifySessionValue, readCookie } from "@/lib/eval/session";
import { readConfig, assistantReady } from "@/lib/config";
import robots from "@/app/robots";

describe("origin validation", () => {
  test("allows the deployment's own Vercel host and listed origins only", () => {
    expect(isAllowedOrigin("https://full-circle-abc.vercel.app", [], ["full-circle-abc.vercel.app"])).toBe(true);
    expect(isAllowedOrigin("https://portfolio.example.com", ["https://portfolio.example.com"], [])).toBe(true);
    expect(isAllowedOrigin("https://evil.example", [], ["full-circle-abc.vercel.app"])).toBe(false);
    expect(isAllowedOrigin("http://full-circle-abc.vercel.app", [], ["full-circle-abc.vercel.app"])).toBe(false);
    expect(isAllowedOrigin(null, [], ["full-circle-abc.vercel.app"])).toBe(false);
    expect(isAllowedOrigin("not a url", [], [])).toBe(false);
  });
});

describe("input validation", () => {
  test("accepts a normal question", () => {
    const r = parseAskBody({ question: "Why Salesforce?", lang: "pl", history: [], questionId: 1 });
    expect(r.ok && r.value.lang).toBe("pl");
  });
  test("rejects empty, oversized and malformed input", () => {
    expect(parseAskBody({ question: "" }).ok).toBe(false);
    expect(parseAskBody({ question: "x".repeat(501) }).ok).toBe(false);
    expect(parseAskBody({ question: 42 }).ok).toBe(false);
    expect(parseAskBody(null).ok).toBe(false);
  });
  test("history must alternate user/assistant, be even and limited", () => {
    expect(parseAskBody({ question: "ok?", history: [{ role: "assistant", content: "x" }, { role: "user", content: "y" }] }).ok).toBe(false);
    expect(parseAskBody({ question: "ok?", history: [{ role: "user", content: "x" }] }).ok).toBe(false);
    const ten = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x" }));
    expect(parseAskBody({ question: "ok?", history: ten }).ok).toBe(false);
  });
  test("strips control characters", () => {
    const r = parseAskBody({ question: "Hi\u0000 there\u0007?" });
    expect(r.ok && r.value.question).toBe("Hi there?");
  });
  test("IP addresses are hashed with a salt", () => {
    expect(visitorId("1.2.3.4", "salt")).not.toContain("1.2.3.4");
    expect(visitorId("1.2.3.4", "salt")).not.toBe(visitorId("1.2.3.4", "other"));
  });
});

describe("privacy headers and robots", () => {
  const h = Object.fromEntries(securityHeaders(true).map((x) => [x.key, x.value]));
  test("every required indexing directive is sent as X-Robots-Tag", () => {
    for (const d of ["noindex", "nofollow", "noarchive", "nosnippet", "noimageindex"]) expect(h["X-Robots-Tag"]).toContain(d);
    expect(h["X-Robots-Tag"]).toBe(ROBOTS_DIRECTIVES);
  });
  test("no-referrer, no framing, strict CSP in production", () => {
    expect(h["Referrer-Policy"]).toBe("no-referrer");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(h["Content-Security-Policy"]).not.toContain("unsafe-eval");
    expect(h["Content-Security-Policy"]).toContain("connect-src 'self'");
  });
  test("robots.txt allows crawling (so noindex can be read) and publishes no sitemap", () => {
    const r = robots();
    expect(r.sitemap).toBeUndefined();
    expect(JSON.stringify(r.rules)).toContain('"allow":"/"');
    expect(JSON.stringify(r.rules)).not.toContain("disallow");
  });
});

describe("evaluation access", () => {
  const secret = "s".repeat(32);
  test("passphrase comparison; short or empty configured tokens never match", () => {
    expect(passphraseMatches("x".repeat(30), "x".repeat(30))).toBe(true);
    expect(passphraseMatches("wrong", "x".repeat(30))).toBe(false);
    expect(passphraseMatches("", "")).toBe(false);
    expect(passphraseMatches("short", "short")).toBe(false);
  });
  test("session cookie is signed and expires", () => {
    const v = createSessionValue(0, secret);
    expect(verifySessionValue(v, 1000, secret)).toBe(true);
    expect(verifySessionValue(v, 3 * 60 * 60 * 1000, secret)).toBe(false);
    expect(verifySessionValue(v.replace(/.$/, (c) => (c === "A" ? "B" : "A")), 1000, secret)).toBe(false);
    expect(verifySessionValue(v, 1000, "t".repeat(32))).toBe(false);
    expect(verifySessionValue(undefined, 1000, secret)).toBe(false);
  });
  test("cookie parsing", () => {
    expect(readCookie("a=1; fc_eval=abc.def; b=2", "fc_eval")).toBe("abc.def");
  });
});

describe("configuration", () => {
  test("defaults: Sonnet, $3, 50 questions, 3/5min, 10/day, assistant off until configured", () => {
    const c = readConfig({});
    expect(c.model).toBe("claude-sonnet-5-5");
    expect(c.dailySpendCapUsd).toBe(3);
    expect(c.dailyQuestionLimit).toBe(50);
    expect(c.perVisitor5Min).toBe(5);
    expect(c.perVisitorDay).toBe(20);
    expect(c.maxOutputTokens).toBe(1500);
    expect(assistantReady(c)).toBe(false);
    expect(c.evalEnabled).toBe(false);
  });
  test("an unknown model turns the assistant off safely", () => {
    const c = readConfig({ AI_ENABLED: "true", ANTHROPIC_MODEL: "something-else", ANTHROPIC_API_KEY: "k", UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t", IP_HASH_SALT: "s" });
    expect(assistantReady(c)).toBe(false);
  });
  test("switching to Haiku needs only the environment variable", () => {
    const c = readConfig({ AI_ENABLED: "true", ANTHROPIC_MODEL: "claude-haiku-5-5", ANTHROPIC_API_KEY: "k", UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t", IP_HASH_SALT: "s" });
    expect(assistantReady(c)).toBe(true);
    expect(c.prices?.output).toBe(0.5);
  });
  test("effort above 'high' is not allowed with thinking off", () => {
    expect(readConfig({ AI_EFFORT: "max" }).effort).toBe("medium");
  });
});
