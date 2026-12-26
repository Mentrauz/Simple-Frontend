import type { MetadataRoute } from "next"
import { SITE_URL } from "@/lib/site"
import { PROJECTS } from "@/lib/work"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...PROJECTS.map(({ slug }) => `/work/${slug}`)].map((path) => ({ url: `${SITE_URL}${path}` }))
}
