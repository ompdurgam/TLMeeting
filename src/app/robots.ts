import type { MetadataRoute } from "next";

/** Internal system: search engines must not list it. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
