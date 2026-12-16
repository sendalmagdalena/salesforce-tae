import type { MetadataRoute } from "next";

/**
 * Crawling is deliberately ALLOWED: a crawler blocked by robots.txt can never read the noindex
 * header and meta tag, and the page could still be indexed from links elsewhere (Google Search Central).
 * No sitemap is published.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/" }] };
}
