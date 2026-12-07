import type { MetadataRoute } from "next";

/** Private wedding site: keep search engines out, except the public privacy page. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/privacy", disallow: "/" }] };
}
