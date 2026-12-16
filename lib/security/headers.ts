/**
 * Response headers applied to every route, including robots.txt, API routes and static files.
 *
 * Indexing: every directive the brief requires, as a header. The same directives are also set
 * as HTML robots metadata in app/layout.tsx. robots.txt deliberately ALLOWS crawling so that
 * compliant crawlers can fetch pages and read these noindex instructions.
 */
export const ROBOTS_DIRECTIVES = "noindex, nofollow, noarchive, nosnippet, noimageindex";

export function buildContentSecurityPolicy(isProduction: boolean): string {
  const scriptSrc = isProduction ? "'self' 'unsafe-inline'" : "'self' 'unsafe-inline' 'unsafe-eval'";
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

export function securityHeaders(isProduction: boolean): { key: string; value: string }[] {
  return [
    { key: "X-Robots-Tag", value: ROBOTS_DIRECTIVES },
    { key: "Referrer-Policy", value: "no-referrer" },
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(isProduction) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
