import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyPage } from "@/components/Projects";
import { projects, site } from "@/content/site";

// Every case study is built ahead of time, so there is no wait to fill.
export const instant = false;

export function generateStaticParams() {
  return projects.filter((p) => p.study).map((p) => ({ slug: p.slug }));
}

const find = (slug: string) => projects.find((p) => p.study && p.slug === slug);

export async function generateMetadata({ params }: PageProps<"/classic/projects/[slug]">): Promise<Metadata> {
  const project = find((await params).slug);
  return project ? { title: `${project.title} · ${site.name}`, description: project.blurb } : {};
}

export default async function ClassicStudy({ params }: PageProps<"/classic/projects/[slug]">) {
  const project = find((await params).slug);
  if (!project) notFound();
  return (
    <div className="classic-inner study-page">
      <CaseStudyPage slug={project.slug} classic />
    </div>
  );
}
