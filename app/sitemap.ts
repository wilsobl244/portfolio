import type { MetadataRoute } from "next";
import { address } from "@/content/address";
import { projects } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const studies = projects.filter((p) => p.study).map((p) => `/classic/projects/${p.slug}`);
  return ["", "/classic", ...studies].map((path) => ({ url: address + path }));
}
